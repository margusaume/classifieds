/*
 * kuuluta add-on widget (mode B). Two ways to place it on a host page:
 *   1. <script src="https://<app>/embed.js" data-site="kava-ee" data-category="elektroonika/telerid" data-limit="6" async></script>
 *      → the widget appears where the script tag is.
 *   2. <div class="kuuluta-widget" data-site="kava-ee" data-category="elektroonika"></div> + the script anywhere
 *      → every such div gets a widget.
 */
(function () {
  var script = document.currentScript
  var origin = new URL(script ? script.src : '/embed.js', location.href).origin
  var n = 0

  function mount(el, opts, insertAfter) {
    var name = 'kuuluta-' + (++n)
    var p = new URLSearchParams()
    ;['site', 'category', 'limit', 'lang'].forEach(function (k) { if (opts[k]) p.set(k, opts[k]) })
    var f = document.createElement('iframe')
    f.name = name
    f.src = origin + '/embed?' + p.toString()
    f.title = 'kuuluta'
    f.loading = 'lazy'
    f.style.cssText = 'width:100%;border:0;display:block;height:300px;overflow:hidden'
    f.setAttribute('scrolling', 'no')
    if (insertAfter) el.parentNode.insertBefore(f, el.nextSibling)
    else el.appendChild(f)
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== origin || !e.data || e.data.kuuluta !== 'height') return
    var f = document.querySelector('iframe[name="' + e.data.name + '"]')
    if (f) f.style.height = Math.ceil(e.data.height) + 'px'
  })

  var divs = document.querySelectorAll('.kuuluta-widget:not([data-mounted])')
  divs.forEach(function (d) { d.setAttribute('data-mounted', '1'); mount(d, d.dataset, false) })
  if (!divs.length && script && script.dataset.site) mount(script, script.dataset, true)
})()
