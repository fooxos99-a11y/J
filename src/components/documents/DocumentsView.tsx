"use client";

import type { DragEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { AdditionsPanel } from "@/components/documents/AdditionsPanel";
import { DocumentToolbar } from "@/components/documents/DocumentToolbar";
import { TemplateMenu } from "@/components/documents/TemplateMenu";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { documentsService } from "@/services/documents.service";
import type { DocumentAddition, DocumentAdditionCategory, DocumentTemplate } from "@/types/documents";

const blankContent = '<div class="document-page" data-document-page="true"><p><br></p></div>';

function fileName(name: string) {
  return name.trim().replace(/[\\/:*?"<>|]/g, "-") || "مستند";
}

function escapeAttribute(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function imageBoxHtml(src: string, alt: string, width = 240, top = 24) {
  return `<span class="document-image-box" contenteditable="false" draggable="false" style="left:24px;top:${top}px;width:${width}px"><img src="${escapeAttribute(src)}" alt="${escapeAttribute(alt)}" draggable="false" /><span class="document-resize-handle is-nw" data-resize="nw"></span><span class="document-resize-handle is-ne" data-resize="ne"></span><span class="document-resize-handle is-sw" data-resize="sw"></span><span class="document-resize-handle is-se" data-resize="se"></span></span>`;
}

function rgbToHex(value: string) {
  const numbers = value.match(/\d+/g)?.slice(0, 3).map(Number);
  if (!numbers || numbers.length < 3) return "#111827";
  return `#${numbers.map((number) => number.toString(16).padStart(2, "0")).join("")}`;
}

function safeDocumentContent(value: unknown) {
  if (typeof value !== "string" || value === "[object Object]") return blankContent;
  if (value.includes('data-document-page="true"') || value.includes("data-document-page='true'")) return value;
  return `<div class="document-page" data-document-page="true">${value || "<p><br></p>"}</div>`;
}

export function DocumentsView() {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLInputElement | null>(null);
  const selectionRef = useRef<Range | null>(null);
  const drawingPathRef = useRef<SVGPathElement | null>(null);
  const historyRef = useRef<string[]>([blankContent]);
  const historyIndexRef = useRef(0);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [content, setContent] = useState(blankContent);
  const [message, setMessage] = useState("");
  const [additions, setAdditions] = useState<DocumentAddition[]>([]);
  const [additionCategories, setAdditionCategories] = useState<DocumentAdditionCategory[]>([]);
  const [tableMenu, setTableMenu] = useState<{ x: number; y: number } | null>(null);
  const [textColor, setTextColor] = useState("#111827");
  const [penActive, setPenActive] = useState(false);
  const [penWidth, setPenWidth] = useState(4);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [deleteTemplateOpen, setDeleteTemplateOpen] = useState(false);
  const selectedTemplate = templates.find((template) => template.id === selectedTemplateId) ?? null;

  useEffect(() => {
    void Promise.all([
      documentsService.getTemplates(),
      documentsService.getAdditions(),
      documentsService.getAdditionCategories(),
    ])
      .then(([nextTemplates, nextAdditions, nextCategories]) => {
        setTemplates(nextTemplates.map((template) => ({ ...template, content: safeDocumentContent(template.content) })));
        setAdditions(nextAdditions);
        setAdditionCategories(nextCategories);
      })
      .catch((error) => setMessage(error instanceof Error ? error.message : "تعذر تحميل المستندات"));
  }, []);

  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.innerHTML = safeDocumentContent(content);
    prepareDocumentPages();
    prepareEditorImages();
    const initialContent = historySnapshot();
    historyRef.current = [initialContent];
    historyIndexRef.current = 0;
    updateHistoryControls();
  }, [content, selectedTemplateId]);

  function prepareEditorImages() {
    const editor = editorRef.current;
    const firstPage = editor?.querySelector<HTMLElement>(".document-page");
    editor?.querySelectorAll<HTMLElement>(".document-image-box").forEach((box) => {
      const page = box.closest<HTMLElement>(".document-page") ?? firstPage;
      if (page && box.parentElement !== page) page.appendChild(box);
      box.draggable = false;
      box.style.height = "";
      if (!box.style.left) box.style.left = "24px";
      if (!box.style.top) box.style.top = "24px";
      if (box.querySelector(".document-resize-handle")) return;
      ["nw", "ne", "sw", "se"].forEach((position) => {
        const handle = document.createElement("span");
        handle.className = `document-resize-handle is-${position}`;
        handle.dataset.resize = position;
        box.appendChild(handle);
      });
    });
  }

  function prepareDocumentPages() {
    const editor = editorRef.current;
    if (!editor) return;
    const pages = Array.from(editor.querySelectorAll<HTMLElement>(".document-page"));
    if (!pages.length) {
      editor.innerHTML = blankContent;
    }
    Array.from(editor.querySelectorAll<HTMLElement>(".document-page")).forEach((page, index) => {
      page.dataset.documentPage = "true";
      page.contentEditable = "true";
      page.querySelector(".document-page-delete")?.remove();
      if (index > 0) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "document-page-delete";
        button.contentEditable = "false";
        button.setAttribute("aria-label", "حذف الصفحة");
        button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        page.appendChild(button);
      }
    });
  }

  function currentContent() {
    if (!editorRef.current) return content;
    const clone = editorRef.current.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".document-page-delete").forEach((button) => button.remove());
    return clone.innerHTML;
  }

  function saveTemplateInState(template: DocumentTemplate) {
    setTemplates((current) => current.some((item) => item.id === template.id)
      ? current.map((item) => item.id === template.id ? template : item)
      : [template, ...current]);
  }

  function saveSelection() {
    const selection = window.getSelection();
    if (selection?.rangeCount) selectionRef.current = selection.getRangeAt(0);
  }

  function restoreSelection() {
    const activePage = getActivePage();
    activePage?.focus();
    const selection = window.getSelection();
    if (selection && selectionRef.current) {
      selection.removeAllRanges();
      selection.addRange(selectionRef.current);
      return true;
    }
    return false;
  }

  function getActivePage() {
    const selection = window.getSelection();
    const node = selection?.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    return element?.closest<HTMLElement>(".document-page") ?? editorRef.current?.querySelector<HTMLElement>(".document-page") ?? null;
  }

  function syncContent() {
    saveSelection();
    updateTextColor();
    recordHistory();
  }

  function updateHistoryControls() {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }

  function historySnapshot() {
    if (!editorRef.current) return blankContent;
    const clone = editorRef.current.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".document-image-box").forEach((image) => image.classList.remove("is-selected", "is-moving"));
    clone.querySelectorAll(".document-page-delete").forEach((button) => button.remove());
    return clone.innerHTML;
  }

  function recordHistory() {
    const snapshot = historySnapshot();
    const current = historyRef.current[historyIndexRef.current];
    if (snapshot === current) {
      updateHistoryControls();
      return;
    }
    historyRef.current = [...historyRef.current.slice(0, historyIndexRef.current + 1), snapshot].slice(-100);
    historyIndexRef.current = historyRef.current.length - 1;
    updateHistoryControls();
  }

  function restoreHistory(index: number) {
    const snapshot = historyRef.current[index];
    if (!editorRef.current || snapshot === undefined) return;
    historyIndexRef.current = index;
    editorRef.current.innerHTML = snapshot;
    prepareDocumentPages();
    prepareEditorImages();
    selectionRef.current = null;
    updateHistoryControls();
  }

  function undoHistory() {
    if (historyIndexRef.current <= 0) return;
    restoreHistory(historyIndexRef.current - 1);
  }

  function redoHistory() {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    restoreHistory(historyIndexRef.current + 1);
  }

  function updateTextColor() {
    const value = document.queryCommandValue("foreColor");
    if (!value) return;
    setTextColor(value.startsWith("rgb") ? rgbToHex(value) : value);
  }

  function runCommand(command: string, value?: string) {
    if (command === "undo") {
      undoHistory();
      return;
    }
    if (command === "redo") {
      redoHistory();
      return;
    }
    const hasSelection = restoreSelection();
    const listCount = command === "insertOrderedList" ? editorRef.current?.querySelectorAll("ol").length ?? 0 : 0;
    document.execCommand(command, false, value);

    if (command === "insertOrderedList" && hasSelection && (editorRef.current?.querySelectorAll("ol").length ?? 0) === listCount) {
      const selection = window.getSelection();
      const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
      if (range) {
        const list = document.createElement("ol");
        const item = document.createElement("li");
        item.appendChild(document.createElement("br"));
        list.appendChild(item);
        range.deleteContents();
        range.insertNode(list);
        range.selectNodeContents(item);
        range.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }

    syncContent();
  }

  function applyFontSize(size: string) {
    restoreSelection();
    document.execCommand("fontSize", false, "7");
    editorRef.current?.querySelectorAll('font[size="7"]').forEach((font) => {
      const span = document.createElement("span");
      span.style.fontSize = `${size}px`;
      span.innerHTML = font.innerHTML;
      font.replaceWith(span);
    });
    syncContent();
  }

  function insertHtml(html: string) {
    const hasSelection = restoreSelection();
    if (hasSelection) {
      document.execCommand("insertHTML", false, html);
    } else {
      getActivePage()?.insertAdjacentHTML("beforeend", html);
    }
    syncContent();
  }

  function nextFloatingImageTop() {
    const page = getActivePage();
    if (!page) return 24;
    const tableBottom = Array.from(page.querySelectorAll("table")).reduce((bottom, table) => {
      return Math.max(bottom, (table as HTMLElement).offsetTop + (table as HTMLElement).offsetHeight);
    }, 0);
    const imageBottom = Array.from(page.querySelectorAll<HTMLElement>(".document-image-box")).reduce((bottom, image) => {
      return Math.max(bottom, image.offsetTop + image.offsetHeight);
    }, 0);
    return Math.max(24, tableBottom ? tableBottom + 16 : 24, imageBottom ? imageBottom + 16 : 24);
  }

  function insertFloatingImage(src: string, alt: string, width: number) {
    const page = getActivePage();
    if (!page) return;
    page.insertAdjacentHTML("beforeend", imageBoxHtml(src, alt, width, nextFloatingImageTop()));
    prepareEditorImages();
    syncContent();
    selectNewestImage();
  }

  function avoidTables(left: number, top: number, width: number, height: number) {
    const editor = getActivePage();
    if (!editor) return { left, top };
    let nextTop = top;
    const gap = 12;
    for (const table of Array.from(editor.querySelectorAll<HTMLElement>("table"))) {
      const overlaps = left < table.offsetLeft + table.offsetWidth
        && left + width > table.offsetLeft
        && nextTop < table.offsetTop + table.offsetHeight
        && nextTop + height > table.offsetTop;
      if (overlaps) nextTop = table.offsetTop + table.offsetHeight + gap;
    }
    return { left, top: nextTop };
  }

  function separateImagesFromTables() {
    const pages = editorRef.current?.querySelectorAll<HTMLElement>(".document-page");
    pages?.forEach((page) => page.querySelectorAll<HTMLElement>(".document-image-box").forEach((image) => {
      const position = avoidTables(image.offsetLeft, image.offsetTop, image.offsetWidth, image.offsetHeight);
      image.style.left = `${position.left}px`;
      image.style.top = `${position.top}px`;
    }));
  }

  function selectNewestImage() {
    window.requestAnimationFrame(() => {
      const images = editorRef.current?.querySelectorAll<HTMLElement>(".document-image-box");
      images?.forEach((image) => image.classList.remove("is-selected"));
      images?.item(images.length - 1)?.classList.add("is-selected");
    });
  }

  function insertAddition(addition: DocumentAddition) {
    if (addition.kind === "image") {
      insertFloatingImage(addition.value, addition.name, 180);
      return;
    }
    if (addition.kind === "file") {
      insertHtml(`<a href="${escapeAttribute(addition.value)}" download="${escapeAttribute(addition.name)}">${addition.name}</a>`);
      return;
    }
    insertHtml(addition.value);
  }

  async function insertImageFile(file: File) {
    if (!file.type.startsWith("image/")) return;
    try {
      const imageUrl = await documentsService.uploadDocumentImage(file);
      insertFloatingImage(imageUrl, file.name, 240);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع الصورة");
    }
  }

  function chooseImage(files: FileList | null) {
    const file = files?.[0];
    if (file) void insertImageFile(file);
    if (imageRef.current) imageRef.current.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const raw = event.dataTransfer.getData("application/x-document-addition");
    if (raw) {
      insertAddition(JSON.parse(raw) as DocumentAddition);
      return;
    }

    const file = event.dataTransfer.files?.[0];
    if (file) void insertImageFile(file);
  }

  function handleImagePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const element = event.target instanceof Element ? event.target : null;
    const box = element?.closest(".document-image-box") as HTMLElement | null;
    if (!box) return;
    const imageBox = box;

    event.preventDefault();
    editorRef.current?.querySelectorAll(".document-image-box").forEach((image) => image.classList.remove("is-selected"));
    imageBox.classList.add("is-selected");

    const resizeDirection = element?.closest<HTMLElement>("[data-resize]")?.dataset.resize ?? "";
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = imageBox.getBoundingClientRect().width;
    const startHeight = imageBox.getBoundingClientRect().height;
    const aspectRatio = startWidth / Math.max(startHeight, 1);
    const startLeft = imageBox.offsetLeft;
    const startTop = imageBox.offsetTop;
    const editor = editorRef.current;
    const editorWidth = editor?.clientWidth ?? startLeft + startWidth;
    const editorHeight = editor?.scrollHeight ?? startTop + startHeight;
    const imageRect = imageBox.getBoundingClientRect();
    const grabOffsetX = event.clientX - imageRect.left;
    const grabOffsetY = event.clientY - imageRect.top;
    editor?.setPointerCapture(event.pointerId);

    function onPointerMove(pointerEvent: globalThis.PointerEvent) {
      const deltaX = pointerEvent.clientX - startX;
      const deltaY = pointerEvent.clientY - startY;

      if (resizeDirection) {
        const horizontalDelta = resizeDirection.includes("w") ? -deltaX : deltaX;
        const verticalDelta = (resizeDirection.includes("n") ? -deltaY : deltaY) * aspectRatio;
        const widthDelta = Math.abs(horizontalDelta) >= Math.abs(verticalDelta) ? horizontalDelta : verticalDelta;
        const maxWidth = resizeDirection.includes("w") ? startLeft + startWidth : editorWidth - startLeft;
        const nextWidth = Math.min(Math.max(48, startWidth + widthDelta), Math.max(48, maxWidth));
        const nextHeight = nextWidth / aspectRatio;
        imageBox.style.width = `${nextWidth}px`;
        imageBox.style.left = `${Math.max(0, resizeDirection.includes("w") ? startLeft + startWidth - nextWidth : startLeft)}px`;
        imageBox.style.top = `${Math.max(0, resizeDirection.includes("n") ? startTop + startHeight - nextHeight : startTop)}px`;
        return;
      }

      const editorRect = editor?.getBoundingClientRect();
      if (!editorRect) return;
      const nextLeft = pointerEvent.clientX - editorRect.left - grabOffsetX;
      const nextTop = pointerEvent.clientY - editorRect.top - grabOffsetY;
      const safePosition = avoidTables(
        Math.min(Math.max(0, nextLeft), Math.max(0, editorWidth - startWidth)),
        Math.min(Math.max(0, nextTop), Math.max(0, editorHeight - startHeight)),
        startWidth,
        startHeight,
      );
      imageBox.style.left = `${safePosition.left}px`;
      imageBox.style.top = `${safePosition.top}px`;
      imageBox.classList.add("is-moving");
    }

    function onPointerUp(pointerEvent: globalThis.PointerEvent) {
      window.removeEventListener("pointermove", onPointerMove);
      imageBox.classList.remove("is-moving");
      if (editor?.hasPointerCapture(pointerEvent.pointerId)) editor.releasePointerCapture(pointerEvent.pointerId);
      const safePosition = avoidTables(imageBox.offsetLeft, imageBox.offsetTop, imageBox.offsetWidth, imageBox.offsetHeight);
      imageBox.style.left = `${safePosition.left}px`;
      imageBox.style.top = `${safePosition.top}px`;

      syncContent();
    }

    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp, { once: true });
  }

  function drawingPoint(event: ReactPointerEvent<HTMLDivElement>) {
    const page = (event.target instanceof Element ? event.target.closest<HTMLElement>(".document-page") : null) ?? getActivePage();
    if (!page) return null;
    const rect = page.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function handleDrawingPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const page = event.target instanceof Element ? event.target.closest<HTMLElement>(".document-page") : null;
    if (!penActive || !page) return;
    if (event.target instanceof Element && event.target.closest(".document-image-box")) return;
    event.preventDefault();
    const point = drawingPoint(event);
    if (!point) return;

    let layer = page.querySelector<SVGSVGElement>(".document-drawing-layer");
    if (!layer) {
      layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      layer.classList.add("document-drawing-layer");
      layer.setAttribute("contenteditable", "false");
      page.appendChild(layer);
    }
    layer.setAttribute("viewBox", `0 0 ${page.clientWidth} ${page.scrollHeight}`);

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", `M ${point.x} ${point.y}`);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", textColor);
    path.setAttribute("stroke-width", String(penWidth));
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    layer.appendChild(path);
    drawingPathRef.current = path;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleDrawingPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const path = drawingPathRef.current;
    if (!penActive || !path) return;
    event.preventDefault();
    const point = drawingPoint(event);
    if (!point) return;
    path.setAttribute("d", `${path.getAttribute("d")} L ${point.x} ${point.y}`);
  }

  function handleDrawingPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drawingPathRef.current) return;
    drawingPathRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    syncContent();
  }

  function insertTable() {
    const html = "<table><tbody><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>";
    const hasSelection = restoreSelection();
    if (hasSelection) document.execCommand("insertHTML", false, html);
    else getActivePage()?.insertAdjacentHTML("beforeend", html);
    separateImagesFromTables();
    syncContent();
  }

  function addPage() {
    const editor = editorRef.current;
    if (!editor) return;
    editor.insertAdjacentHTML("beforeend", '<div class="document-page" data-document-page="true"><p><br></p></div>');
    prepareDocumentPages();
    const pages = editor.querySelectorAll<HTMLElement>(".document-page");
    const nextPage = pages.item(pages.length - 1);
    const nextParagraph = nextPage.querySelector<HTMLElement>("p");
    if (nextParagraph) {
      const range = document.createRange();
      range.selectNodeContents(nextParagraph);
      range.collapse(true);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      selectionRef.current = range;
    }
    editor.focus();
    syncContent();
  }

  function deletePage(page: HTMLElement) {
    const pages = editorRef.current?.querySelectorAll<HTMLElement>(".document-page");
    if (!pages || pages.length <= 1) return;
    page.remove();
    prepareDocumentPages();
    syncContent();
  }

  function getActiveTableCell() {
    const selection = window.getSelection();
    const node = selection?.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    return element?.closest("td,th") as HTMLTableCellElement | null;
  }

  function insertTableRow() {
    const cell = getActiveTableCell();
    const row = cell?.parentElement as HTMLTableRowElement | null;
    if (!row) return;
    const clone = row.cloneNode(true) as HTMLTableRowElement;
    Array.from(clone.cells).forEach((nextCell) => {
      nextCell.innerHTML = "<br>";
    });
    row.after(clone);
    separateImagesFromTables();
    syncContent();
  }

  function insertTableColumn() {
    const cell = getActiveTableCell();
    const table = cell?.closest("table");
    if (!cell || !table) return;
    const index = cell.cellIndex + 1;
    Array.from(table.rows).forEach((row) => {
      const nextCell = row.insertCell(Math.min(index, row.cells.length));
      nextCell.innerHTML = "<br>";
    });
    separateImagesFromTables();
    syncContent();
  }

  function deleteTableRow() {
    const cell = getActiveTableCell();
    const row = cell?.parentElement as HTMLTableRowElement | null;
    if (!row) return;
    row.remove();
    syncContent();
  }

  function deleteTableColumn() {
    const cell = getActiveTableCell();
    const table = cell?.closest("table");
    if (!cell || !table) return;
    const index = cell.cellIndex;
    Array.from(table.rows).forEach((row) => row.cells[index]?.remove());
    syncContent();
  }

  function handleEditorContextMenu(event: ReactMouseEvent<HTMLDivElement>) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target?.closest("table")) {
      setTableMenu(null);
      return;
    }
    event.preventDefault();
    saveSelection();
    setTableMenu({ x: event.clientX, y: event.clientY });
  }

  function runTableMenu(action: () => void) {
    action();
    setTableMenu(null);
  }

  function createTemplate(name: string, initialContent = blankContent) {
    const templateContent = typeof initialContent === "string" ? initialContent : blankContent;
    const template: DocumentTemplate = {
      id: `template-${Date.now()}`,
      name,
      category: "خطابات",
      content: templateContent,
      updatedAt: new Date().toISOString(),
    };
    saveTemplateInState(template);
    setSelectedTemplateId(template.id);
    setContent(template.content);
    setMessage("");
  }

  function selectTemplate(template: DocumentTemplate) {
    setSelectedTemplateId(template.id);
    setContent(safeDocumentContent(template.content));
  }

  function updateSelectedTemplate(template: DocumentTemplate) {
    const nextTemplate = { ...template, updatedAt: new Date().toISOString() };
    saveTemplateInState(nextTemplate);
    void documentsService.saveTemplate(nextTemplate)
      .then((saved) => saveTemplateInState(saved))
      .catch((error) => setMessage(error instanceof Error ? error.message : "تعذر حفظ القالب"));
  }

  function deleteTemplate() {
    if (!selectedTemplate) return;
    const nextTemplates = templates.filter((template) => template.id !== selectedTemplate.id);
    setTemplates(nextTemplates);
    setSelectedTemplateId(nextTemplates[0]?.id ?? null);
    setContent(safeDocumentContent(nextTemplates[0]?.content));
    setMessage("تم حذف القالب");
    void documentsService.deleteTemplate(selectedTemplate.id)
      .catch((error) => setMessage(error instanceof Error ? error.message : "تعذر حذف القالب"));
  }

  function saveTemplate() {
    const nextContent = currentContent();
    if (!selectedTemplate) {
      createTemplate("قالب جديد", nextContent);
      return;
    }
    updateSelectedTemplate({ ...selectedTemplate, content: nextContent });
    setMessage("تم الحفظ");
  }

  async function exportWord() {
    const { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, HeadingLevel, AlignmentType } = await import("docx");
    const source = document.createElement("div");
    source.innerHTML = currentContent();
    const pageNodes = Array.from(source.querySelectorAll<HTMLElement>(".document-page"));
    const nodes = pageNodes.length ? pageNodes.flatMap((page, index) => {
      const pageChildren = Array.from(page.children).filter((child) => !(child as HTMLElement).classList.contains("document-page-delete"));
      if (index === 0) return pageChildren;
      return [Object.assign(document.createElement("div"), { className: "document-export-page-break" }), ...pageChildren];
    }) : Array.from(source.children);
    const children = nodes.flatMap((node) => {
      if (node.tagName === "TABLE") {
        const rows = Array.from(node.querySelectorAll("tr")).map((row) => new TableRow({
          children: Array.from(row.children).map((cell) => new TableCell({
            children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun(cell.textContent ?? "")] })],
          })),
        }));
        return [new Table({ rows, width: { size: 100, type: "pct" } })];
      }
      if ((node as HTMLElement).classList.contains("document-export-page-break")) {
        return [new Paragraph({ pageBreakBefore: true, children: [new TextRun(" ")] })];
      }
      const text = node.textContent?.trim();
      if (!text) return [];
      return [new Paragraph({
        heading: node.tagName === "H1" ? HeadingLevel.HEADING_1 : node.tagName === "H2" ? HeadingLevel.HEADING_2 : undefined,
        alignment: AlignmentType.RIGHT,
        children: [new TextRun(text)],
      })];
    });
    const doc = new Document({
      sections: [{
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1021, right: 1021, bottom: 1021, left: 1021 },
          },
        },
        children: children.length ? children : [new Paragraph(" ")],
      }],
    });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName(selectedTemplate?.name ?? "مستند")}.docx`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function exportPdf() {
    const html2pdf = (await import("html2pdf.js")).default as () => {
      set: (options: Record<string, unknown>) => { from: (element: HTMLElement) => { save: () => Promise<void> } };
    };
    const wrapper = document.createElement("div");
    wrapper.dir = "rtl";
    wrapper.innerHTML = `<div class="document-export-pdf" style="font-family:Arial,Tahoma,sans-serif;line-height:1.8">${currentContent()}</div>`;
    wrapper.querySelectorAll(".document-page-delete").forEach((button) => button.remove());
    document.body.appendChild(wrapper);
    await html2pdf().set({
      margin: 0,
      filename: `${fileName(selectedTemplate?.name ?? "مستند")}.pdf`,
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    }).from(wrapper).save();
    wrapper.remove();
  }

  async function deleteAddition(addition: DocumentAddition) {
    setAdditions((current) => current.filter((item) => item.id !== addition.id));
    try {
      await documentsService.deleteAddition(addition.id);
      setMessage("تم حذف الإضافة");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حذف الإضافة");
    }
  }

  async function saveCategory(category: DocumentAdditionCategory) {
    setAdditionCategories((current) => current.some((item) => item.id === category.id) ? current.map((item) => item.id === category.id ? category : item) : [...current, category]);
    try {
      const saved = await documentsService.saveAdditionCategory(category);
      setAdditionCategories((current) => current.map((item) => item.id === category.id ? saved : item));
      setMessage("تم حفظ التصنيف");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حفظ التصنيف");
    }
  }

  async function deleteCategory(category: DocumentAdditionCategory) {
    setAdditionCategories((current) => current.filter((item) => item.id !== category.id));
    setAdditions((current) => current.filter((item) => item.categoryId !== category.id));
    try {
      await documentsService.deleteAdditionCategory(category.id);
      setMessage("تم حذف التصنيف");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حذف التصنيف");
    }
  }

  async function uploadAdditionImage(categoryId: string, file: File, name: string) {
    if (!file.type.startsWith("image/")) return;
    try {
      const uploaded = await documentsService.uploadAdditionFile(categoryId, file, name);
      await documentsService.saveAddition(uploaded);
      setAdditions((current) => [...current, uploaded]);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع الإضافة");
    }
  }

  return (
    <DashboardLayout>
      <div className="grid gap-4">
        {message ? <div className="rounded-xl bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800">{message}</div> : null}

        <DocumentToolbar
          onCommand={runCommand}
          onFont={(font) => runCommand("fontName", font)}
          onFontSize={applyFontSize}
          textColor={textColor}
          onImage={() => imageRef.current?.click()}
          onTable={insertTable}
          penActive={penActive}
          penWidth={penWidth}
          onPenActiveChange={setPenActive}
          onPenWidthChange={setPenWidth}
          canUndo={canUndo}
          canRedo={canRedo}
          templateMenu={<TemplateMenu templates={templates} selectedTemplateId={selectedTemplateId} onSelect={selectTemplate} onCreate={createTemplate} />}
        />

        <input ref={imageRef} className="sr-only" type="file" accept="image/*" onChange={(event) => chooseImage(event.target.files)} />

        <div dir="ltr" className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div dir="rtl">
            <AdditionsPanel
              categories={additionCategories}
              additions={additions}
              onInsert={insertAddition}
              onDeleteAddition={deleteAddition}
              onSaveCategory={saveCategory}
              onDeleteCategory={deleteCategory}
              onUploadImage={uploadAdditionImage}
            />
          </div>

          <div dir="rtl" className="grid min-w-0 gap-3">
            <div className="documents-workspace overflow-auto rounded-2xl border border-zinc-200 bg-zinc-100 p-3 sm:p-6">
              <div
                ref={editorRef}
                className={`document-pages mx-auto grid w-[210mm] max-w-full gap-6 text-right text-base leading-8 text-zinc-950 outline-none ${penActive ? "is-drawing" : ""}`}
                suppressContentEditableWarning
                dir="rtl"
                onInput={syncContent}
                onKeyUp={saveSelection}
                onMouseUp={syncContent}
                onPointerDown={(event) => {
                  const target = event.target instanceof Element ? event.target : null;
                  const deleteButton = target?.closest<HTMLElement>(".document-page-delete");
                  if (deleteButton) {
                    event.preventDefault();
                    const page = deleteButton.closest<HTMLElement>(".document-page");
                    if (page) deletePage(page);
                    return;
                  }
                  if (!target?.closest(".document-image-box")) {
                    editorRef.current?.querySelectorAll(".document-image-box").forEach((image) => image.classList.remove("is-selected"));
                  }
                  setTableMenu(null);
                  handleDrawingPointerDown(event);
                  handleImagePointerDown(event);
                }}
                onPointerMove={handleDrawingPointerMove}
                onPointerUp={handleDrawingPointerUp}
                onPointerCancel={handleDrawingPointerUp}
                onContextMenu={handleEditorContextMenu}
                onFocus={saveSelection}
                onDrop={handleDrop}
                onDragOver={(event) => event.preventDefault()}
              />
              <div className="mx-auto mt-3 flex w-[210mm] max-w-full justify-center">
                <Button type="button" variant="ghost" className="min-h-8 rounded-lg px-3 text-xs text-teal-700" onClick={addPage}>
                  + إضافة صفحة
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pe-16 sm:pe-20">
              <Dropdown label="تحميل" placement="top">
                <div className="grid gap-1">
                  <Button type="button" variant="ghost" className="justify-start rounded-lg" onClick={exportWord}>Word</Button>
                  <Button type="button" variant="ghost" className="justify-start rounded-lg" onClick={exportPdf}>PDF</Button>
                </div>
              </Dropdown>
              {selectedTemplate ? <Button type="button" variant="danger" onClick={() => setDeleteTemplateOpen(true)}>حذف</Button> : null}
              <Button type="button" onClick={saveTemplate}>حفظ</Button>
            </div>
          </div>
        </div>
      </div>

      {tableMenu ? (
        <div className="fixed z-[90] grid min-w-40 gap-1 rounded-xl border border-zinc-200 bg-white p-2 text-sm shadow-xl shadow-zinc-950/10" style={{ left: tableMenu.x, top: tableMenu.y }}>
          <Button type="button" variant="ghost" className="justify-start rounded-lg" onClick={() => runTableMenu(insertTableRow)}>إضافة صف</Button>
          <Button type="button" variant="ghost" className="justify-start rounded-lg" onClick={() => runTableMenu(insertTableColumn)}>إضافة عمود</Button>
          <Button type="button" variant="ghost" className="justify-start rounded-lg text-rose-600" onClick={() => runTableMenu(deleteTableRow)}>حذف صف</Button>
          <Button type="button" variant="ghost" className="justify-start rounded-lg text-rose-600" onClick={() => runTableMenu(deleteTableColumn)}>حذف عمود</Button>
        </div>
      ) : null}
      <ConfirmModal
        open={deleteTemplateOpen}
        title="حذف القالب؟"
        onConfirm={() => {
          deleteTemplate();
          setDeleteTemplateOpen(false);
        }}
        onClose={() => setDeleteTemplateOpen(false)}
      />
    </DashboardLayout>
  );
}
