/* Copyright 2026 StealthyPsycho (Vioi). All rights reserved in original contributions. */
/* Native PNG frames share small transfer packs. Only requested, visible previews are decoded. */
(() => {
  'use strict';
  const batches = new Map();
  const urls = new Map();
  const bytes = new WeakMap();
  const selector = 'img[data-sprite]';

  async function contents(path) {
    if (!batches.has(path)) {
      const pending = fetch(path).then(response => {
        if (!response.ok) throw new Error('Sprite pack HTTP ' + response.status);
        return response.blob();
      }).catch(error => {
        batches.delete(path);
        throw error;
      });
      batches.set(path, pending);
    }
    return batches.get(path);
  }

  async function resolve(ref) {
    if (!ref) return '';
    const match = /^(assets\/sprites\/frames-\d+\.bin)#(\d+),(\d+)$/.exec(ref);
    if (!match) return ref;
    if (urls.has(ref)) return urls.get(ref);
    const blob = await contents(match[1]);
    const offset = Number(match[2]);
    const end = offset + Number(match[3]);
    if (end <= offset || end > blob.size) throw new Error('Invalid sprite interval');
    if (!urls.has(ref)) urls.set(ref, URL.createObjectURL(blob.slice(offset, end, 'image/png')));
    return urls.get(ref);
  }

  async function show(img) {
    const ref = img.dataset.sprite;
    if (!ref || bytes.get(img) === ref) return;
    bytes.set(img, ref);
    try {
      const src = await resolve(ref);
      if (img.dataset.sprite === ref) img.src = src;
    } catch {
      bytes.delete(img);
      img.classList.add('sprite-unavailable');
    }
  }

  const viewport = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      viewport.unobserve(entry.target);
      show(entry.target);
    }
  }, {rootMargin: '300px'});

  function observe(img) {
    if (!img.isConnected || !img.dataset.sprite) return;
    if (!viewport || !img.dataset.sprite.includes('.bin#')) show(img);
    else viewport.observe(img);
  }

  function bind(node = document) {
    if (node.nodeType === Node.ELEMENT_NODE && node.matches(selector)) observe(node);
    if (node.querySelectorAll) node.querySelectorAll(selector).forEach(observe);
  }

  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') observe(record.target);
      else record.addedNodes.forEach(bind);
    }
  }).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-sprite']});
  window.JourneySprites = {bind, resolve};
  bind();
})();
