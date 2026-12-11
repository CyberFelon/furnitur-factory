// Turns a rendered export <svg> element into a downloadable SVG or PNG file.

function download(href, filename) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function safeFilename(name) {
  return (name || 'floor-plan').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'floor-plan';
}

export async function exportSvgElement(svg, format, filename) {
  const markup = new XMLSerializer().serializeToString(svg);
  const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${markup}`], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    if (format === 'svg') {
      download(url, `${filename}.svg`);
      return;
    }
    const width = Number(svg.getAttribute('width'));
    const height = Number(svg.getAttribute('height'));
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const pngUrl = URL.createObjectURL(png);
    download(pngUrl, `${filename}.png`);
    setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
