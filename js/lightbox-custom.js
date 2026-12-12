
(function ($) {
  'use strict';

  // Disable Lightbox2 default behavior (we provide our own Windows Photos-like viewer)
  try {
    if (window.lightbox && typeof lightbox.option === 'function') {
      lightbox.option({ albumLabel: '' });
      lightbox.disable = function(){};
    }
    $(document).off('click.lbclick');
    $(document).off('click', 'a[rel^="lightbox"], area[rel^="lightbox"], a[data-lightbox], area[data-lightbox]');
  } catch (e) {}

  var groups = {};
  var currentGroup = null;
  var currentIndex = 0;
  var scale = 1;      // 1 = fit-to-screen
  var minScale = 0.1;
  var maxScale = 8;
  var isDragging = false;
  var dragStart = { x: 0, y: 0, left: 0, top: 0 };
  var $viewer, $img, $stage, $title, $counter, $slider, $zoomLabel;

  function buildViewer() {
    if ($viewer) return;
    $viewer = $(
      '<div class="ps-viewer" aria-hidden="true" role="dialog" aria-label="Image viewer">' +
        '<div class="ps-topbar">' +
          '<button type="button" class="ps-btn ps-close" aria-label="Close" title="Close (Esc)">' +
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
          '</button>' +
          '<div class="ps-title-wrap"><div class="ps-title"></div><div class="ps-counter"></div></div>' +
          '<div class="ps-zoom-controls">' +
            '<button type="button" class="ps-btn ps-zoom-out" aria-label="Zoom out" title="Zoom out (-)">' +
              '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>' +
            '</button>' +
            '<input type="range" class="ps-zoom-slider" min="10" max="800" value="100" step="1" aria-label="Zoom">' +
            '<button type="button" class="ps-btn ps-zoom-in" aria-label="Zoom in" title="Zoom in (+)">' +
              '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>' +
            '</button>' +
            '<span class="ps-zoom-label">100%</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="ps-nav ps-prev" aria-label="Previous image" title="Previous">' +
          '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>' +
        '</button>' +
        '<div class="ps-stage" tabindex="0">' +
          '<div class="ps-image-wrap">' +
            '<img class="ps-image" src="" alt="" draggable="false">' +
          '</div>' +
        '</div>' +
        '<button type="button" class="ps-nav ps-next" aria-label="Next image" title="Next">' +
          '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>' +
        '</button>' +
      '</div>'
    );
    $('body').append($viewer);
    $img = $viewer.find('.ps-image');
    $stage = $viewer.find('.ps-stage');
    $title = $viewer.find('.ps-title');
    $counter = $viewer.find('.ps-counter');
    $slider = $viewer.find('.ps-zoom-slider');
    $zoomLabel = $viewer.find('.ps-zoom-label');

    $viewer.on('click', '.ps-close', function (e) { e.preventDefault(); e.stopPropagation(); closeViewer(); });
    $viewer.on('click', '.ps-prev', function (e) { e.preventDefault(); e.stopPropagation(); navigate(-1); });
    $viewer.on('click', '.ps-next', function (e) { e.preventDefault(); e.stopPropagation(); navigate(1); });
    $viewer.on('click', '.ps-zoom-in', function (e) { e.preventDefault(); e.stopPropagation(); zoomBy(1.2); });
    $viewer.on('click', '.ps-zoom-out', function (e) { e.preventDefault(); e.stopPropagation(); zoomBy(1 / 1.2); });

    $slider.on('input', function () {
      computeMaxScale();
      setScale(parseInt(this.value, 10) / 100, true);
    });

    // Prevent background scroll when viewer is open
    $viewer.on('wheel', function (e) {
      if (!$viewer.hasClass('open')) return;
      // Allow wheel on stage (we handle zoom there)
      if ($(e.target).closest('.ps-stage').length) return;
      e.preventDefault();
    });

    // Wheel zoom on stage (like Windows Photos)
    $stage.on('wheel', function (e) {
      if (!$viewer.hasClass('open')) return;
      e.preventDefault();
      var delta = e.originalEvent.deltaY;
      if (delta < 0) zoomBy(1.15);
      else zoomBy(1 / 1.15);
    });

    // Drag to pan when zoomed
    $stage.on('mousedown', function (e) {
      if (e.button !== 0) return;
      if (scale <= 1.01) return;
      isDragging = true;
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
      dragStart.left = $stage.scrollLeft();
      dragStart.top = $stage.scrollTop();
      $stage.addClass('dragging');
      e.preventDefault();
    });
    $(document).on('mousemove.psviewer', function (e) {
      if (!isDragging) return;
      $stage.scrollLeft(dragStart.left - (e.clientX - dragStart.x));
      $stage.scrollTop(dragStart.top - (e.clientY - dragStart.y));
    });
    $(document).on('mouseup.psviewer', function () {
      if (!isDragging) return;
      isDragging = false;
      $stage.removeClass('dragging');
    });

    // Double click toggles fit / 200%
    $img.on('dblclick', function (e) {
      e.preventDefault();
      computeMaxScale();
      if (scale > 1.05) setScale(1, false);
      else setScale(2, true);
    });
  }

  function collectGroups() {
    groups = {};
    $('[data-lightbox]').each(function () {
      var group = $(this).attr('data-lightbox') || 'default';
      var href = $(this).attr('href');
      var title = $(this).attr('data-title') || '';
      if (!href) return;
      if (!groups[group]) groups[group] = [];
      var exists = groups[group].some(function (it) { return it.href === href && it.title === title; });
      if (!exists) groups[group].push({ href: href, title: title });
    });
  }

  function openViewer(group, href) {
    buildViewer();
    collectGroups();
    currentGroup = group || 'default';
    var items = groups[currentGroup] || [];
    currentIndex = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].href === href) { currentIndex = i; break; }
    }
    $viewer.addClass('open').attr('aria-hidden', 'false');
    $('body').addClass('ps-viewer-open');
    render();
    setTimeout(function(){ $stage.focus(); }, 50);
  }

  function closeViewer() {
    if (!$viewer) return;
    $viewer.removeClass('open').attr('aria-hidden', 'true');
    $('body').removeClass('ps-viewer-open');
    $img.attr('src', '');
    isDragging = false;
  }

  function computeMaxScale() {
    var natW = $img[0] ? $img[0].naturalWidth : 0;
    var natH = $img[0] ? $img[0].naturalHeight : 0;
    if (!natW || !natH) { maxScale = 8; return; }
    var stageW = Math.max(100, $stage.width() - 40);
    var stageH = Math.max(100, $stage.height() - 40);
    var fitRatio = Math.min(stageW / natW, stageH / natH, 1);
    var baseW = natW * fitRatio;
    // Allow zoom until image is at least natural width or 800% of fit, whichever larger.
    var naturalScale = natW / baseW; // scale where image reaches natural width
    maxScale = Math.max(8, Math.ceil(naturalScale * 1.2));
    $slider.attr('max', Math.round(maxScale * 100));
    $slider.attr('min', 10);
  }

  function render() {
    var items = groups[currentGroup] || [];
    if (!items.length) return;
    var item = items[currentIndex];
    $title.text(item.title || '');
    $counter.text((currentIndex + 1) + ' / ' + items.length);
    $viewer.find('.ps-prev, .ps-next').toggle(items.length > 1);

    scale = 1;
    $slider.val(100);
    $zoomLabel.text('100%');
    $stage.removeClass('zoomed').scrollLeft(0).scrollTop(0);
    $img.css({ width: 'auto', height: 'auto', maxWidth: '100%', maxHeight: '100%' });
    $img.removeClass('loaded');

    $img.off('load.ps').on('load.ps', function () {
      $img.addClass('loaded');
      computeMaxScale();
      scale = 1;
      applyScale();
      $stage.scrollLeft(0);
      $stage.scrollTop(0);
    });
    $img.attr('src', item.href);
    $img.attr('alt', item.title || 'Image');

    // If cached
    if ($img[0].complete && $img[0].naturalWidth) {
      computeMaxScale();
      scale = 1;
      applyScale();
    }
  }

  function navigate(dir) {
    var items = groups[currentGroup] || [];
    if (items.length < 2) return;
    currentIndex = (currentIndex + dir + items.length) % items.length;
    render();
  }

  function applyScale() {
    if (!$img || !$img[0]) return;
    var natW = $img[0].naturalWidth || 0;
    var natH = $img[0].naturalHeight || 0;
    if (!natW || !natH) return;

    var pct = Math.round(scale * 100);
    $slider.val(pct);
    $zoomLabel.text(pct + '%');

    // Available viewport inside the stage (this is the "screen" for the image)
    var stageW = Math.max(100, $stage.innerWidth() - 20);
    var stageH = Math.max(100, $stage.innerHeight() - 20);

    // Fit size = how Windows Photos shows the whole image at 100%
    var fitRatio = Math.min(stageW / natW, stageH / natH);
    // Do not upscale tiny images beyond 100% of fit baseline unless zoomed
    if (fitRatio > 1) fitRatio = 1;
    var baseW = natW * fitRatio;
    var baseH = natH * fitRatio;

    if (scale <= 1.01) {
      // FIT mode: whole image visible, centered
      $img.css({
        width: Math.round(baseW) + 'px',
        height: Math.round(baseH) + 'px',
        maxWidth: 'none',
        maxHeight: 'none',
        cursor: 'default'
      });
      $stage.removeClass('zoomed');
      $stage.scrollLeft(0);
      $stage.scrollTop(0);
    } else {
      // ZOOMED mode: image grows (can exceed viewport), user pans/scrolls
      var targetW = Math.round(baseW * scale);
      var targetH = Math.round(baseH * scale);
      $img.css({
        width: targetW + 'px',
        height: targetH + 'px',
        maxWidth: 'none',
        maxHeight: 'none',
        cursor: isDragging ? 'grabbing' : 'grab'
      });
      $stage.addClass('zoomed');
    }
  }

  function setScale(newScale, keepCenter) {
    newScale = Math.max(minScale, Math.min(maxScale, newScale));
    if (keepCenter && $stage && $stage.length && scale > 1.01) {
      var el = $stage[0];
      var oldScrollW = el.scrollWidth || 1;
      var oldScrollH = el.scrollHeight || 1;
      var ratioX = (el.scrollLeft + el.clientWidth / 2) / oldScrollW;
      var ratioY = (el.scrollTop + el.clientHeight / 2) / oldScrollH;
      scale = newScale;
      applyScale();
      if (scale > 1.01) {
        el.scrollLeft = (ratioX * el.scrollWidth) - (el.clientWidth / 2);
        el.scrollTop = (ratioY * el.scrollHeight) - (el.clientHeight / 2);
      }
    } else {
      scale = newScale;
      applyScale();
      if (scale > 1.01 && $stage && $stage.length) {
        // keep top centered-ish when zooming from fit
        // no-op
      }
    }
  }

  function zoomBy(factor) {
    if (!$img[0] || !$img[0].naturalWidth) return;
    computeMaxScale();
    setScale(scale * factor, true);
  }

  $(function () {
    buildViewer();
    collectGroups();

    // Capture-phase interceptor so our viewer always wins over Lightbox2
    document.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('[data-lightbox]') : null;
      if (!link) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      var group = link.getAttribute('data-lightbox') || 'default';
      var href = link.getAttribute('href');
      openViewer(group, href);
    }, true);

    // Keyboard controls
    $(document).on('keydown', function (e) {
      if (!$viewer || !$viewer.hasClass('open')) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;

      if (e.key === 'Escape') { e.preventDefault(); closeViewer(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); navigate(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); navigate(1); }
      else if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') { e.preventDefault(); zoomBy(1.2); }
      else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') { e.preventDefault(); zoomBy(1 / 1.2); }
      else if (e.key === '0') { e.preventDefault(); setScale(1, false); }
    });

    // Prevent page scroll behind viewer on touch/wheel outside stage
    document.addEventListener('wheel', function (e) {
      if (!$viewer || !$viewer.hasClass('open')) return;
      if ($(e.target).closest('.ps-stage').length) return;
      e.preventDefault();
    }, { passive: false });

    document.addEventListener('touchmove', function (e) {
      if (!$viewer || !$viewer.hasClass('open')) return;
      if ($(e.target).closest('.ps-stage').length) return;
      e.preventDefault();
    }, { passive: false });
  });

})(jQuery);
