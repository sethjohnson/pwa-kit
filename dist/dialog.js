/**
 * Safari fallback for `<dialog closedby="any">`.
 * Closes a modal dialog when a pointerdown + pointerup both land outside its rect.
 */
export function installDialogClosedByPolyfill() {
    if (typeof document === "undefined" ||
        typeof HTMLDialogElement === "undefined" ||
        "closedBy" in HTMLDialogElement.prototype) {
        return () => { };
    }
    const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let activeOutsideDialog = null;
    const onPointerDown = (e) => {
        const target = e.target;
        if (target instanceof HTMLDialogElement && target.getAttribute("closedby") === "any") {
            activeOutsideDialog = outside(e, target) ? target : null;
        }
        else {
            activeOutsideDialog = null;
        }
    };
    const onPointerUp = (e) => {
        if (activeOutsideDialog && outside(e, activeOutsideDialog)) {
            activeOutsideDialog.close();
        }
        activeOutsideDialog = null;
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointerup", onPointerUp);
    return () => {
        document.removeEventListener("pointerdown", onPointerDown);
        document.removeEventListener("pointerup", onPointerUp);
    };
}
//# sourceMappingURL=dialog.js.map