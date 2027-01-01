/* Small helpers that old phone engines lack. Newer phones skip them. */
[Array, String, Uint8Array, Uint8ClampedArray, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array].forEach(function (C) {
  if (!C.prototype.at) Object.defineProperty(C.prototype, 'at', { configurable: true, writable: true, value: function (n) { n = Math.trunc(n) || 0; return this[n < 0 ? n + this.length : n]; } });
});
if (window.Blob && !Blob.prototype.arrayBuffer) Blob.prototype.arrayBuffer = function () { return new Response(this).arrayBuffer(); };
