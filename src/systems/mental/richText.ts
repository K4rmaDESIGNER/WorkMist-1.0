const ALLOWED_TAGS = new Set(["B", "STRONG", "I", "EM", "U", "S", "BR", "DIV", "P", "SPAN", "FONT"]);
const ALLOWED_COLORS = /^(#[0-9a-f]{3,8}|rgba?\([\d.,%\s]+\)|hsla?\([\d.,%\s]+\)|[a-z]{1,20})$/i;
const ALLOWED_FONT_SIZES = /^(?:\d+(?:\.\d+)?(?:px|pt|em|rem|%)|small|medium|large|x-large|xx-large)$/i;

export function sanitizeRichText(html: string): string {
  const documentNode = new DOMParser().parseFromString(html, "text/html");

  const cleanNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return documentNode.createTextNode(node.textContent ?? "");
    }
    if (!(node instanceof HTMLElement)) return null;

    const tagName = node.tagName.toUpperCase();
    const children = Array.from(node.childNodes)
      .map(cleanNode)
      .filter((child): child is Node => child !== null);
    if (!ALLOWED_TAGS.has(tagName)) {
      const fragment = documentNode.createDocumentFragment();
      children.forEach((child) => fragment.appendChild(child));
      return fragment;
    }

    const element = documentNode.createElement(tagName === "FONT" ? "span" : tagName.toLowerCase());
    if (tagName === "SPAN" || tagName === "FONT") {
      const color = (tagName === "FONT" ? node.getAttribute("color") : node.style.color)?.trim() ?? "";
      const fontSize = tagName === "FONT"
        ? ({ "1": "10px", "2": "13px", "3": "16px", "4": "18px", "5": "24px", "6": "32px", "7": "48px" }[node.getAttribute("size") ?? ""] ?? "")
        : node.style.fontSize.trim();
      if (color && ALLOWED_COLORS.test(color)) element.style.color = color;
      if (fontSize && ALLOWED_FONT_SIZES.test(fontSize)) element.style.fontSize = fontSize;
    }
    children.forEach((child) => element.appendChild(child));
    return element;
  };

  const output = documentNode.createElement("div");
  Array.from(documentNode.body.childNodes)
    .map(cleanNode)
    .filter((node): node is Node => node !== null)
    .forEach((node) => output.appendChild(node));
  return output.innerHTML;
}
