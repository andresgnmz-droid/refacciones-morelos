/* Comparador reutilizable del ERP (botón "Comparar" de cada sección).
   Cada sección calcula sus propias cifras y usa estas piezas para pintarlas igual en todos lados:
     ERPCMP.ZONAS / zonaDe(cedis)         las dos zonas (Soler y Muñiz) y a cuál pertenece cada CEDIS
     ERPCMP.chips(host, opciones, sel, max, alCambiar)   selección múltiple con botones (mínimo 2 para comparar)
     ERPCMP.barras(items, series, fmt)    barras horizontales: una fila por elemento comparado, una barra por serie
     ERPCMP.tabla(items, filas, opc)      tabla lado a lado: una columna por elemento comparado + diferencia mayor-menor
   Usa los colores del tema (variables CSS) y no depende de la hoja de estilo de cada página.
   Si cambias este archivo, sube el número de VERSION en sw.js. */
(function(root){
  "use strict";

  var ZONAS = {
    soler: { nombre: "Zona Daniel Soler",    cedis: ["MCV", "MJO", "MPU"], texto: "Cuernavaca, Jojutla y Puente de Ixtla" },
    muniz: { nombre: "Zona José David Muñiz", cedis: ["MCU", "MAX", "MCC"], texto: "Cuautla, Axochiapan y Cocoyoc" }
  };
  // Acepta el prefijo (MCV) o el nombre (Cuernavaca, Puente De Ixtla...)
  var NOMBRES = { cuernavaca: "MCV", jojutla: "MJO", "puente de ixtla": "MPU", cuautla: "MCU", axochiapan: "MAX", cocoyoc: "MCC" };
  function prefijo(c){
    var s = String(c || "").trim();
    if(/^M[A-Z]{2}/.test(s)) return s.slice(0, 3);
    return NOMBRES[s.toLowerCase()] || s.slice(0, 3);
  }
  function zonaDe(c){
    var p = prefijo(c);
    return ZONAS.soler.cedis.indexOf(p) >= 0 ? "soler" : (ZONAS.muniz.cedis.indexOf(p) >= 0 ? "muniz" : "");
  }

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var CSS = ".cmp-chips{display:flex;flex-wrap:wrap;gap:6px}" +
    ".cmp-chips button{border:1px solid var(--border);background:var(--surface);color:var(--ink-soft);font:inherit;font-weight:600;font-size:13px;padding:7px 12px;border-radius:999px;cursor:pointer}" +
    ".cmp-chips button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}" +
    ".cmp-chips button:disabled{opacity:.45;cursor:not-allowed}" +
    ".cmp-tbl{overflow:auto;border:1px solid var(--border);border-radius:14px;background:var(--surface)}" +
    ".cmp-tbl table{width:100%;border-collapse:collapse;font-size:13px}" +
    ".cmp-tbl th{position:sticky;top:0;background:var(--surface);text-align:left;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:var(--ink-faint);padding:9px 12px;border-bottom:1px solid var(--border);white-space:nowrap}" +
    ".cmp-tbl td{padding:8px 12px;border-bottom:1px solid var(--border);vertical-align:top}" +
    ".cmp-tbl .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}" +
    ".cmp-tbl tr.tot td{font-weight:700;background:var(--surface-alt)}" +
    ".cmp-tbl td.max{font-weight:700}" +
    ".cmp-tbl td.pos{color:var(--bad)}.cmp-tbl td.neg{color:var(--good)}" +
    ".cmp-tbl td.dif{color:var(--ink-soft)}" +
    ".cmp-bars{display:flex;flex-direction:column;gap:12px}" +
    ".cmp-b{display:grid;grid-template-columns:minmax(120px,210px) 1fr;gap:10px;align-items:center;font-size:13px}" +
    ".cmp-b .nm{font-weight:600;color:var(--ink)}" +
    ".cmp-b .ln{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;margin:2px 0}" +
    ".cmp-b .t{height:12px;background:var(--surface-alt);border-radius:99px;overflow:hidden}" +
    ".cmp-b .t i{display:block;height:100%;border-radius:99px}" +
    ".cmp-b .v{font-variant-numeric:tabular-nums;color:var(--ink-soft);font-size:12.5px;min-width:96px;text-align:right}" +
    ".cmp-ley{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--ink-soft)}" +
    ".cmp-ley i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}";
  function estilos(){
    if(typeof document === "undefined" || document.getElementById("cmp-css")) return;
    var s = document.createElement("style"); s.id = "cmp-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  // opciones: [{k, label, off?}]  sel: arreglo de k elegidos (se modifica)  max: tope de elementos
  function chips(host, opciones, sel, max, alCambiar){
    estilos();
    host.textContent = ""; host.className = "cmp-chips";
    opciones.forEach(function(o){
      var b = document.createElement("button"); b.type = "button"; b.textContent = o.label;
      var on = sel.indexOf(o.k) >= 0; if(on) b.className = "on";
      if(!on && max && sel.length >= max) b.disabled = true;
      b.addEventListener("click", function(){
        var i = sel.indexOf(o.k);
        if(i >= 0) sel.splice(i, 1); else if(!max || sel.length < max) sel.push(o.k);
        chips(host, opciones, sel, max, alCambiar); if(alCambiar) alCambiar(sel);
      });
      host.appendChild(b);
    });
  }

  var COLORES = ["var(--accent)", "var(--ink-faint)", "var(--warn)", "var(--bad)"];
  // items: [{label, sub?}]   series: [{label, vals:[n por elemento], color?}]   fmt: número → texto
  function barras(items, series, fmt){
    estilos();
    var max = 0; series.forEach(function(s){ s.vals.forEach(function(v){ if(Math.abs(v || 0) > max) max = Math.abs(v || 0); }); });
    if(max <= 0) return '<p style="color:var(--ink-faint);font-size:13px">Sin cifras para graficar con esta selección.</p>';
    var h = '<div class="cmp-bars">';
    items.forEach(function(it, i){
      h += '<div class="cmp-b"><div class="nm">' + esc(it.label) + (it.sub ? '<div style="font-weight:400;font-size:11.5px;color:var(--ink-faint)">' + esc(it.sub) + "</div>" : "") + "</div><div>";
      series.forEach(function(s, j){
        var v = s.vals[i], w = v == null ? 0 : Math.max(0, Math.abs(v) / max * 100);
        h += '<div class="ln"><span class="t"><i style="width:' + w + "%;background:" + (s.color || COLORES[j % COLORES.length]) + (j ? ";opacity:.55" : "") + '"></i></span><span class="v">' + (v == null ? "—" : esc(fmt(v))) + "</span></div>";
      });
      h += "</div></div>";
    });
    h += "</div>";
    if(series.length > 1){
      h += '<div class="cmp-ley" style="margin-top:10px">' + series.map(function(s, j){ return '<span><i style="background:' + (s.color || COLORES[j % COLORES.length]) + (j ? ";opacity:.55" : "") + '"></i>' + esc(s.label) + "</span>"; }).join("") + "</div>";
    }
    return h;
  }

  // filas: [{cols:[texto fijo, ...], vals:[número|null por elemento], total?:true, cls?:(valor)=>clase, fmt?:fn, dif?:false}]
  // opc: { fijas:["Clase","Denominación"], fmt: fn por omisión, difTitulo:"Diferencia (mayor − menor)" }
  // Devuelve el elemento DOM de la tabla.
  function tabla(items, filas, opc){
    estilos(); opc = opc || {};
    var fmt0 = opc.fmt || function(v){ return String(v); }, fijas = opc.fijas || [""];
    var w = document.createElement("div"); w.className = "cmp-tbl";
    var h = "<table><thead><tr>" + fijas.map(function(t){ return "<th>" + esc(t) + "</th>"; }).join("") +
      items.map(function(it){ return '<th class="n">' + esc(it.label) + "</th>"; }).join("") + (items.length > 1 && opc.dif !== false ? '<th class="n">' + esc(opc.difTitulo || "Diferencia (mayor − menor)") + "</th>" : "") + "</tr></thead><tbody>";
    filas.forEach(function(f){
      var fmt = f.fmt || fmt0, nums = f.vals.filter(function(v){ return v != null && !isNaN(v); });
      var mx = nums.length > 1 ? Math.max.apply(null, nums) : null;
      h += "<tr" + (f.total ? ' class="tot"' : "") + ">" + f.cols.map(function(c){ return "<td>" + esc(c) + "</td>"; }).join("");
      f.vals.forEach(function(v){
        var cls = "n" + (mx != null && v === mx && !f.sinMax ? " max" : "") + (f.cls && v != null ? " " + (f.cls(v) || "") : "");
        h += '<td class="' + cls + '">' + (v == null || isNaN(v) ? "—" : esc(fmt(v))) + "</td>";
      });
      if(items.length > 1 && opc.dif !== false){
        h += '<td class="n dif">' + (nums.length > 1 && f.dif !== false ? esc((f.fmtDif || fmt)(Math.max.apply(null, nums) - Math.min.apply(null, nums))) : "—") + "</td>";
      }
      h += "</tr>";
    });
    w.innerHTML = h + "</tbody></table>";
    return w;
  }

  root.ERPCMP = { ZONAS: ZONAS, zonaDe: zonaDe, prefijo: prefijo, chips: chips, barras: barras, tabla: tabla, esc: esc };
  if(typeof module !== "undefined" && module.exports) module.exports = root.ERPCMP;
})(typeof window !== "undefined" ? window : globalThis);
