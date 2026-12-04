/* Comparador reutilizable de SIGEFLOT (botón "Comparar" de cada sección).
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
    if(/^MM[A-Z]{2}/.test(s)) return s.slice(1, 4);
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
    ".cmp-tbl tr.tot td{font-weight:700;background:var(--surface-alt,#e4eaef)}" +
    ".cmp-tbl td.max{font-weight:700}" +
    ".cmp-tbl td.pos{color:var(--bad,#d63a39)}.cmp-tbl td.neg{color:var(--good,#0b8a0b)}" +
    ".cmp-tbl td.dif{color:var(--ink-soft)}" +
    ".cmp-bars{display:flex;flex-direction:column;gap:12px}" +
    ".cmp-b{display:grid;grid-template-columns:minmax(120px,210px) 1fr;gap:10px;align-items:center;font-size:13px}" +
    ".cmp-b .nm{font-weight:600;color:var(--ink)}" +
    ".cmp-b .ln{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;margin:2px 0}" +
    ".cmp-b .t{height:12px;background:var(--surface-alt,#e4eaef);border-radius:99px;overflow:hidden}" +
    ".cmp-b .t i{display:block;height:100%;border-radius:99px}" +
    ".cmp-b .v{font-variant-numeric:tabular-nums;color:var(--ink-soft);font-size:12.5px;min-width:96px;text-align:right}" +
    ".cmp-ley{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--ink-soft)}" +
    ".cmp-ley i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}" +
    ".cmp-root .card{background:var(--surface,#fff);border:1px solid var(--border,var(--line,#d3dce3));border-radius:16px;padding:16px;margin:12px 0;box-shadow:var(--shadow,none)}" +
    ".cmp-root h3{margin:0 0 10px;font-size:16px}" +
    ".cmp-root .row{display:flex;gap:10px;flex-wrap:wrap}.cmp-root .grow{flex:1}" +
    ".cmp-root .f{display:flex;flex-direction:column;gap:5px;margin:10px 0;min-width:180px}" +
    ".cmp-root .f label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:var(--ink-faint,var(--muted,#7c93a6))}" +
    ".cmp-root select{font:inherit;padding:8px 10px;border-radius:10px;border:1px solid var(--border,var(--line,#d3dce3));background:var(--surface-alt,#f2f5f7);color:var(--ink,var(--fg,#142433))}" +
    ".cmp-root .stabs{display:flex;gap:6px;flex-wrap:wrap}" +
    ".cmp-root .stabs button{font:inherit;font-weight:600;font-size:13px;padding:7px 14px;border-radius:999px;border:1px solid var(--border,var(--line,#d3dce3));background:var(--surface,#fff);color:var(--ink-soft,var(--muted,#48607a));cursor:pointer}" +
    ".cmp-root .stabs button.on{background:var(--accent,#0e7c86);color:var(--accent-ink,#fff);border-color:var(--accent,#0e7c86)}" +
    ".cmp-root .btn{font:inherit;font-weight:600;padding:8px 14px;border-radius:10px;border:1px solid var(--accent,#0e7c86);background:var(--accent,#0e7c86);color:var(--accent-ink,#fff);cursor:pointer}" +
    ".cmp-root .btn.ghost{background:transparent;color:var(--accent,#0e7c86)}.cmp-root .btn.sm{padding:6px 12px;font-size:13px}" +
    ".cmp-root .sub{font-size:12.5px;color:var(--ink-soft,var(--muted,#48607a));margin:6px 0}" +
    ".cmp-root{margin-top:12px}";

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
      var mx = nums.length > 1 && Math.max.apply(null, nums) !== Math.min.apply(null, nums) ? Math.max.apply(null, nums) : null;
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


  /* Panel de comparación completo para cualquier sección (solo administrador).
     cfg = {
       host:        elemento donde se pinta,
       titulo:      "Comparar correctivos",
       dims:        [{ k:"cedis", label:"CEDIS", opciones:[{k,label}], def:[k,...], max:6, zona:false,
                       item:function(k, opcion){ return { label, sub?, ... lo que necesite calcular }; } }]
                    (con zona:true la dimensión son las dos zonas y item recibe "soler" o "muniz")
       calcular:    function(item, dimK) → { r:{clave:número}, d:{clave:número} }   r = resumen, d = desglose
       resumen:     [{ k, label, fmt, cls?(v), sinMax?, fmtDif? }],
       barras:      [{ k:"r clave", label }] , fmtBarra,
       desglose:    { titulo, col:"Concepto", etiqueta:function(k){...}, fmt, max:30 },
       csv:         "correctivos_comparativo",
       salir:       function(){ ... vuelve a la vista normal ... },
       extra:       function(box, rehacer){ ... filtros propios de la sección (opcional) ... }
     } */
  function panel(cfg){
    estilos();
    var host = cfg.host; host.classList.add("cmp-root"); var st = { dim:cfg.dims[0].k, sel:{} };
    cfg.dims.forEach(function(d){ st.sel[d.k] = (d.def || []).slice(); });
    function mk(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.textContent = x; return e; }
    function campo(l, n){ var f = mk("div", "f"); f.appendChild(mk("label", "", l)); f.appendChild(n); return f; }
    function pintar(){
      host.textContent = "";
      var d = cfg.dims.filter(function(x){ return x.k === st.dim; })[0];
      var box = mk("div", "card");
      var top = mk("div", "row"); top.style.alignItems = "center"; top.appendChild(mk("h3", "", cfg.titulo || "Comparar")); top.appendChild(mk("div", "grow"));
      var bv = mk("button", "btn ghost sm", "Volver a la vista normal"); bv.type = "button"; bv.addEventListener("click", function(){ host.textContent = ""; cfg.salir(); }); top.appendChild(bv);
      box.appendChild(top);
      if(cfg.dims.length > 1){
        var tabs = mk("div", "stabs");
        cfg.dims.forEach(function(x){ var b = mk("button", x.k === st.dim ? "on" : "", x.label); b.type = "button"; b.addEventListener("click", function(){ st.dim = x.k; pintar(); }); tabs.appendChild(b); });
        box.appendChild(campo("Comparar por", tabs));
      }
      var hc = mk("div");
      if(d.zona) hc.appendChild(mk("p", "sub", ZONAS.soler.nombre + " (" + ZONAS.soler.texto + ") contra " + ZONAS.muniz.nombre + " (" + ZONAS.muniz.texto + ")."));
      else { var ch = mk("div"); chips(ch, d.opciones, st.sel[d.k], d.max || 6, pintar); hc.appendChild(campo(d.label + " a comparar (2 a " + (d.max || 6) + ")", ch)); }
      box.appendChild(hc);
      if(cfg.extra) cfg.extra(box, pintar);
      host.appendChild(box);

      var claves = d.zona ? ["soler", "muniz"] : st.sel[d.k];
      if(claves.length < 2){ var av = mk("div", "card", "Elige al menos 2 elementos para comparar."); host.appendChild(av); return; }
      var items = claves.map(function(k){ return d.item(k, (d.opciones || []).filter(function(o){ return o.k === k; })[0]); });
      var res = items.map(function(it){ return cfg.calcular(it, d.k); });
      var cab = items.map(function(it){ return { label:it.label }; });

      if(cfg.barras && cfg.barras.length){
        var cb = mk("div", "card"); cb.appendChild(mk("h3", "", cfg.barrasTitulo || "Comparación"));
        var bx = mk("div"); bx.innerHTML = barras(items, cfg.barras.map(function(b){ return { label:b.label, vals:res.map(function(r){ return r.r[b.k] == null ? null : r.r[b.k]; }) }; }), cfg.fmtBarra || function(v){ return String(v); });
        cb.appendChild(bx); host.appendChild(cb);
      }
      var filas = cfg.resumen.map(function(f){ return { cols:[f.label], vals:res.map(function(r){ var v = r.r[f.k]; return v == null || isNaN(v) ? null : v; }), fmt:f.fmt, cls:f.cls, sinMax:f.sinMax, fmtDif:f.fmtDif }; });
      var cr = mk("div", "card"); cr.appendChild(mk("h3", "", "Resumen")); cr.appendChild(tabla(cab, filas, { fijas:["Concepto"], fmt:cfg.fmtDef || String })); host.appendChild(cr);

      var fd = [];
      if(cfg.desglose){
        var ks = {}; res.forEach(function(r){ Object.keys(r.d || {}).forEach(function(k){ ks[k] = 1; }); });
        var lista = Object.keys(ks).map(function(k){ var tot = 0; res.forEach(function(r){ tot += Math.abs((r.d || {})[k] || 0); }); return { k:k, t:tot }; }).sort(function(a, b){ return b.t - a.t; }).slice(0, cfg.desglose.max || 30);
        fd = lista.map(function(o){ return { cols:[cfg.desglose.etiqueta ? cfg.desglose.etiqueta(o.k) : o.k], vals:res.map(function(r){ var v = (r.d || {})[o.k]; return v == null ? 0 : v; }), fmt:cfg.desglose.fmt }; });
        if(fd.length){
          var cd = mk("div", "card"); cd.appendChild(mk("h3", "", cfg.desglose.titulo));
          cd.appendChild(tabla(cab, fd, { fijas:[cfg.desglose.col || "Concepto"], fmt:cfg.desglose.fmt || cfg.fmtDef || String }));
          if(Object.keys(ks).length > lista.length) cd.appendChild(mk("p", "sub", "Se muestran los " + lista.length + " renglones más grandes de " + Object.keys(ks).length + "; el CSV trae todos."));
          host.appendChild(cd);
        }
      }
      var xf = [[cfg.titulo || "Comparativo"], ["Concepto"].concat(items.map(function(it){ return it.label; }))];
      filas.forEach(function(f){ xf.push([f.cols[0]].concat(f.vals.map(function(v){ return v == null ? "" : Math.round(v * 100) / 100; }))); });
      if(cfg.desglose){
        xf.push([]); xf.push([cfg.desglose.titulo]);
        var todo = {}; res.forEach(function(r){ Object.keys(r.d || {}).forEach(function(k){ todo[k] = 1; }); });
        Object.keys(todo).forEach(function(k){ xf.push([cfg.desglose.etiqueta ? cfg.desglose.etiqueta(k) : k].concat(res.map(function(r){ var v = (r.d || {})[k]; return v == null ? 0 : Math.round(v * 100) / 100; }))); });
      }
      var bd = mk("button", "btn ghost", "Descargar Excel (CSV)"); bd.type = "button";
      bd.addEventListener("click", function(){
        var t = "﻿" + xf.map(function(r){ return r.map(function(x){ return '"' + String(x).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n");
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type:"text/csv;charset=utf-8" })); a.download = (cfg.csv || "comparativo") + ".csv"; a.click();
      });
      host.appendChild(bd);
    }
    pintar();
  }

  root.ERPCMP = { panel: panel, ZONAS: ZONAS, zonaDe: zonaDe, prefijo: prefijo, chips: chips, barras: barras, tabla: tabla, esc: esc };
  if(typeof module !== "undefined" && module.exports) module.exports = root.ERPCMP;
})(typeof window !== "undefined" ? window : globalThis);
