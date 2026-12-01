/**
 * 复制文本到剪贴板。
 * 优先使用异步剪贴板 API；不可用时回退到临时 textarea + execCommand，
 * 以兼容非安全上下文（http 页面）中的旧浏览器。
 */
import { getCSPNonce } from './csp.js';

const FALLBACK_STYLE_ID = 'sej-copy-fallback-style';

function ensureFallbackStyle() {
  if (document.getElementById(FALLBACK_STYLE_ID)) return;
  const style = document.createElement('style');
  const nonce = getCSPNonce();
  if (nonce) style.setAttribute('nonce', nonce);
  style.id = FALLBACK_STYLE_ID;
  style.textContent =
    '.sej-copy-fallback{position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;}';
  (document.head || document.documentElement).appendChild(style);
}

function copyWithTextarea(value) {
  if (typeof document === 'undefined') return false;
  ensureFallbackStyle();
  const area = document.createElement('textarea');
  area.className = 'sej-copy-fallback';
  area.value = value;
  area.setAttribute('readonly', '');
  document.body.appendChild(area);
  const selection = document.getSelection?.();
  const savedRange = selection?.rangeCount ? selection.getRangeAt(0) : null;
  area.select();
  area.setSelectionRange?.(0, value.length);
  let ok;
  try {
    ok = document.execCommand('copy');
  } catch (e) {
    ok = false;
  }
  area.remove();
  if (savedRange && selection) {
    selection.removeAllRanges();
    selection.addRange(savedRange);
  }
  return ok;
}

/** 剪贴板图片只接受 PNG，其他格式先画到画布再导出 */
async function toPngBlob(blob) {
  if (blob.type === 'image/png') return blob;
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/**
 * 把图片本身写入剪贴板。
 * 跨域取图、非安全上下文或浏览器不支持图片剪贴板时返回 false，由调用方回退到复制地址。
 */
export async function copyImage(url) {
  if (!url || !navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return false;
  try {
    const response = await fetch(url);
    if (!response.ok) return false;
    const png = await toPngBlob(await response.blob());
    if (!png) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * 用浏览器自己的复制命令复制一个 Range，结果与用户按 Ctrl+C 完全一致。
 *
 * 直接写 `Selection.toString()` 只是纯文本，且 KaTeX 等公式会把 MathML 里的
 * 字母转成数学斜体（`a` → `𝑎`）；原生复制保留页面原始字符与富文本，
 * 公式粘贴到 Word/Google Docs 里仍是公式。点击跳转条时页面选区已经折叠，
 * 调用方需要传入划词时克隆下来的 Range。
 * @param {Range | null} range 选区快照
 */
export function copySelection(range) {
  if (!range || range.collapsed || !range.startContainer?.isConnected) return false;
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false;
  // Shadow DOM 内的选区属于对应 ShadowRoot，文档选区被钳制后无法还原
  const root = range.startContainer.getRootNode?.();
  const selection =
    typeof root?.getSelection === 'function' ? root.getSelection() : document.getSelection?.();
  if (!selection) return false;
  const saved = [];
  for (let i = 0; i < selection.rangeCount; i += 1) {
    try {
      saved.push(selection.getRangeAt(i).cloneRange());
    } catch (e) {
      // 跨 Shadow DOM 等异常范围直接丢弃
    }
  }
  selection.removeAllRanges();
  try {
    selection.addRange(range);
  } catch (e) {
    // 范围属于其他文档/根节点时无法还原，交给调用方退回纯文本
    saved.forEach((item) => selection.addRange(item));
    return false;
  }
  let ok;
  try {
    ok = document.execCommand('copy');
  } catch (e) {
    ok = false;
  }
  if (!ok && saved.length) {
    // 复制失败时把用户原来的选区还回去，别让快照把它替换掉
    selection.removeAllRanges();
    saved.forEach((item) => selection.addRange(item));
  }
  return ok;
}

export async function copyText(text) {
  const value = String(text ?? '');
  if (!value) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch (e) {
    // 权限被拒绝或页面不支持时继续尝试兼容方案
  }
  return copyWithTextarea(value);
}
