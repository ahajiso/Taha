// Fonctions qui manquent aux navigateurs des télés de quelques années.
(function () {
  function add(proto, name, value) {
    if (!proto[name]) Object.defineProperty(proto, name, { value: value, configurable: true, writable: true });
  }
  function at(i) {
    i = Math.trunc(i) || 0;
    return this[i < 0 ? this.length + i : i];
  }
  add(Array.prototype, "at", at);
  add(String.prototype, "at", at);
  add(Array.prototype, "findLast", function (test) {
    for (var i = this.length - 1; i >= 0; i--) if (test(this[i], i, this)) return this[i];
  });
  add(String.prototype, "replaceAll", function (from, to) {
    return from instanceof RegExp ? this.replace(from, to) : this.split(from).join(to);
  });
  add(Object, "hasOwn", function (object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  });
  add(Object, "fromEntries", function (entries) {
    var out = {};
    Array.from(entries).forEach(function (e) { out[e[0]] = e[1]; });
    return out;
  });
  add(Array.prototype, "flat", function () {
    return [].concat.apply([], this);
  });
  add(Array.prototype, "flatMap", function (f) {
    return [].concat.apply([], this.map(f));
  });
  if (!window.globalThis) window.globalThis = window;
})();
