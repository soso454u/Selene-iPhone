// Keep existing nodes connected when their order is unchanged. Remove obsolete
// nodes first so a new row / timestamp never moves all the following rows.
function patchChildren(parent, desired) {
    const wanted = new Set(desired);
    for (const child of [...parent.children]) if (!wanted.has(child)) child.remove();
    let previous = null;
    for (const child of desired) {
        const next = previous ? previous.nextElementSibling : parent.firstElementChild;
        if (child !== next) parent.insertBefore(child, next);
        previous = child;
    }
}
module.exports = { patchChildren };
