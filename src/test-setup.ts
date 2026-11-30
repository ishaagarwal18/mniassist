// jsdom does not implement getComputedStyle(el, pseudoElt) and logs
// "Not implemented" for every call (Syncfusion components do this).
// Tests never assert on pseudo-element styles, so ignore the argument.
const original = window.getComputedStyle.bind(window);
window.getComputedStyle = ((el: Element) => original(el)) as typeof window.getComputedStyle;
