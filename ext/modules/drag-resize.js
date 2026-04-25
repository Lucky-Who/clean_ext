(() => {
  function makeDraggable(root, handle, onChanged) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startRight = 0;
    let startBottom = 0;

    const move = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      root.style.right = `${Math.max(0, startRight - dx)}px`;
      root.style.bottom = `${Math.max(0, startBottom - dy)}px`;
    };

    const up = () => {
      if (!dragging) return;
      dragging = false;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      onChanged?.();
    };

    handle.addEventListener("mousedown", (e) => {
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startRight = parseInt(root.style.right, 10) || 0;
      startBottom = parseInt(root.style.bottom, 10) || 0;
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
      e.preventDefault();
    });
  }

  function makeResizable(root, handle, minW, minH, onChanged) {
    let resizing = false;
    let startX = 0;
    let startY = 0;
    let startW = 0;
    let startH = 0;

    const move = (e) => {
      if (!resizing) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      root.style.width = `${Math.max(minW, startW + dx)}px`;
      root.style.height = `${Math.max(minH, startH + dy)}px`;
    };

    const up = () => {
      if (!resizing) return;
      resizing = false;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      onChanged?.();
    };

    handle.addEventListener("mousedown", (e) => {
      resizing = true;
      startX = e.clientX;
      startY = e.clientY;
      startW = root.offsetWidth;
      startH = root.offsetHeight;
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
      e.preventDefault();
      e.stopPropagation();
    });
  }

  window.ASLDragResize = {
    makeDraggable,
    makeResizable,
  };
})();
