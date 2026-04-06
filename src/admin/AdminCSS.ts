export const AdminCSS = `
:root {
  --bg:#f2f2f4; --surface:#fff; --border:rgba(0,0,0,0.07);
  --text:#1a1a1c; --sub:#6a6a70; --dim:#adadb3;
  --accent:#0055cc; --aglow:rgba(0,85,204,0.14);
  --green:#28a745; --gbg:rgba(40,167,69,0.1);
  --red:#d92b2b;   --rbg:rgba(217,43,43,0.08);
  --orange:#e08000;--obg:rgba(224,128,0,0.09);
  --blue-bg:rgba(0,85,204,0.07);
  --r:16px; --rsm:10px;
}
*{margin:0;padding:0;box-sizing:border-box;}
html,body{height:100%;}
body{font-family:'Manrope',system-ui,sans-serif;background:var(--bg);color:var(--text);height:100vh;overflow:hidden;display:flex;-webkit-font-smoothing:antialiased;}
::-webkit-scrollbar{width:4px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:rgba(0,0,0,0.1);border-radius:4px;}
.sidebar{width:220px;min-width:220px;background:rgba(255,255,255,0.82);backdrop-filter:blur(24px);border-right:1px solid var(--border);display:flex;flex-direction:column;padding:28px 14px 22px;gap:1px;}
.logo{display:flex;align-items:center;gap:9px;padding:0 10px 24px;}
.logo-sq{width:28px;height:28px;border-radius:7px;background:var(--text);display:grid;place-items:center;color:#fff;font-size:12px;font-weight:800;}
.logo-name{font-size:15.5px;font-weight:800;letter-spacing:-0.3px;}
.nav-sec{font-size:9.5px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:var(--dim);padding:12px 12px 4px;}
.nav-item{display:flex;align-items:center;gap:9px;padding:9px 12px;border-radius:var(--rsm);color:var(--sub);font-size:12.5px;font-weight:500;cursor:pointer;transition:all 0.16s ease;user-select:none;}
.nav-item:hover{background:rgba(0,0,0,0.04);color:var(--text);transform:translateX(2px);}
.nav-item.active{background:var(--blue-bg);color:var(--accent);font-weight:700;}
.nav-item svg{width:14px;height:14px;flex-shrink:0;opacity:0.6;}
.nav-item.active svg{opacity:1;}
.nbadge{margin-left:auto;background:var(--accent);color:#fff;font-size:9px;font-weight:800;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;}
.sidebar-bot{margin-top:auto;}
.sys-card{background:linear-gradient(145deg,rgba(0,85,204,0.07),rgba(0,85,204,0.02));border:1px solid rgba(0,85,204,0.12);border-radius:var(--r);padding:14px;transition:all 0.3s ease;}
.sys-card.maint-on{background:linear-gradient(145deg,rgba(217,119,0,0.2),rgba(217,119,0,0.08)) !important;border-color:rgba(217,119,0,0.45) !important;}
@keyframes slideDown{from{transform:translateY(-100%)}to{transform:translateY(0)}}
.sc-title{font-size:11.5px;font-weight:700;margin-bottom:3px;display:flex;align-items:center;gap:6px;}
.ldot{width:6px;height:6px;border-radius:50%;background:var(--green);display:inline-block;animation:lp 2s infinite;}
@keyframes lp{0%,100%{opacity:1}50%{opacity:0.4}}
.sc-sub{font-size:11px;color:var(--sub);line-height:1.5;margin-bottom:11px;}
.btn-rf{width:100%;background:var(--text);color:#fff;border:none;border-radius:8px;padding:7.5px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;transition:all 0.18s;}
.btn-rf:hover{background:#333;}
.btn-rf:active{transform:scale(0.97);}
.main{flex:1;overflow:hidden;position:relative;}
.page{position:absolute;inset:0;overflow-y:auto;padding:24px 28px;opacity:0;pointer-events:none;transform:translateY(10px);transition:opacity 0.26s ease,transform 0.26s ease;}
.page.active{opacity:1;pointer-events:all;transform:translateY(0);}
.topbar{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;}
.ucap{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--border);border-radius:40px;padding:5px 13px 5px 6px;cursor:pointer;transition:all 0.18s;}
.ucap:hover{box-shadow:0 2px 14px rgba(0,0,0,0.08);}
.uav{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#1a1a1c,#555);display:grid;place-items:center;color:#fff;font-size:10px;font-weight:800;}
.uname{font-size:12px;font-weight:700;}
.tbr{display:flex;align-items:center;gap:7px;}
.spill{display:flex;align-items:center;gap:7px;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:7px 13px;transition:all 0.18s;}
.spill:focus-within{border-color:rgba(0,85,204,0.35);box-shadow:0 0 0 3px var(--aglow);}
.spill input{background:none;border:none;outline:none;font-size:12px;font-family:inherit;color:var(--text);width:150px;}
.spill input::placeholder{color:var(--dim);}
.ibtn{width:34px;height:34px;border-radius:9px;background:var(--surface);border:1px solid var(--border);display:grid;place-items:center;cursor:pointer;color:var(--sub);transition:all 0.18s;}
.ibtn:hover{background:var(--bg);color:var(--text);}
.reload-btn{height:34px;border-radius:9px;background:var(--surface);border:1px solid var(--border);display:inline-flex;align-items:center;gap:7px;padding:0 12px;cursor:pointer;color:var(--sub);transition:all 0.18s;font:inherit;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;}
.reload-btn:hover{background:var(--bg);color:var(--text);}
.reload-btn.loading{opacity:.7;cursor:progress;}
.reload-status{margin-top:-14px;margin-bottom:14px;font-size:11px;font-weight:700;color:var(--sub);}
.ph{margin-bottom:22px;}
.ph-row{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:3px;}
.ph h1{font-size:24px;font-weight:800;letter-spacing:-0.5px;}
.ph p{font-size:12px;color:var(--sub);}
.dchip{font-size:11px;color:var(--sub);font-weight:600;background:var(--surface);border:1px solid var(--border);padding:4px 11px;border-radius:20px;}
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:18px;transition:box-shadow 0.22s,transform 0.22s;}
.card:hover{box-shadow:0 5px 24px rgba(0,0,0,0.08);transform:translateY(-1px);}
.clbl{font-size:10px;font-weight:700;color:var(--dim);letter-spacing:0.07em;text-transform:uppercase;margin-bottom:10px;}
.chead{display:flex;align-items:center;justify-content:space-between;margin-bottom:13px;}
.cmenu{color:var(--dim);cursor:pointer;padding:2px 5px;border-radius:5px;font-size:15px;line-height:1;transition:all 0.13s;}
.cmenu:hover{background:var(--bg);color:var(--sub);}
.bign{font-size:34px;font-weight:800;letter-spacing:-1.5px;line-height:1;}
.bignu{font-size:14px;font-weight:500;color:var(--dim);}
.delta{font-size:11px;font-weight:600;margin-top:3px;}
.dup{color:var(--green);} .dwarn{color:var(--orange);} .ddown{color:var(--red);}
.g{display:grid;gap:13px;}
.g3{grid-template-columns:repeat(3,1fr);}
.g2{grid-template-columns:repeat(2,1fr);}
.sec{display:flex;flex-direction:column;gap:13px;}
.hmap{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;}
.hcell{aspect-ratio:1;border-radius:5px;transition:transform 0.14s,box-shadow 0.14s;cursor:pointer;position:relative;}
.hcell:hover{transform:scale(1.3);z-index:2;box-shadow:0 2px 8px rgba(0,0,0,0.15);}
.hcell.empty{background:transparent!important;pointer-events:none;}
.hcell.today{outline:2px solid var(--accent);outline-offset:1px;}
.h0{background:#eaeaec;}.h1{background:#b8d4f8;}.h2{background:#7aaef2;}.h3{background:#3d7ee8;}.h4{background:#0055cc;}
.hleg{display:flex;align-items:center;gap:5px;font-size:9px;color:var(--dim);font-weight:600;}
.hlcells{display:flex;gap:3px;}.hlc{width:10px;height:10px;border-radius:2px;}
.iitem{display:flex;gap:9px;padding:8px 0;border-bottom:1px solid rgba(0,0,0,0.04);}
.iitem:last-child{border-bottom:none;padding-bottom:0;}
.idot{width:5px;height:5px;border-radius:50%;flex-shrink:0;margin-top:5px;}
.itext{font-size:11.5px;color:var(--sub);line-height:1.55;}
.barsrow{display:flex;align-items:flex-end;gap:8px;height:65px;}
.bw{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;height:100%;justify-content:flex-end;}
.bar{width:100%;border-radius:3px 3px 0 0;background:linear-gradient(180deg,var(--accent),rgba(0,85,204,0.12));transition:height 0.55s cubic-bezier(.34,1.1,.64,1);cursor:pointer;min-height:2px;}
.bar:hover{filter:brightness(1.15);}
.blbl{font-size:8px;color:var(--dim);font-weight:600;}
.pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:20px;font-size:10.5px;font-weight:700;}
.pg{background:var(--gbg);color:var(--green);}
.pr{background:var(--rbg);color:var(--red);}
.pgr{background:rgba(0,0,0,0.05);color:var(--sub);}
.po{background:var(--obg);color:var(--orange);}
.pb{background:var(--blue-bg);color:var(--accent);}
.pdot{width:5px;height:5px;border-radius:50%;background:currentColor;animation:lp 2s infinite;}
.synct{font-size:30px;font-weight:800;letter-spacing:-1px;}
.btnp{background:var(--accent);color:#fff;border:none;border-radius:9px;padding:8.5px 17px;font-size:12px;font-weight:700;cursor:pointer;transition:all 0.2s;font-family:inherit;}
.btnp:hover{background:#0066ee;box-shadow:0 4px 16px var(--aglow);transform:translateY(-1px);}
.btnp:active{transform:scale(0.97);}
.btn-disabled{opacity:.55 !important;cursor:not-allowed !important;pointer-events:none;}
.btno{background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9px;padding:8.5px 17px;font-size:12px;font-weight:700;cursor:pointer;transition:all 0.18s;font-family:inherit;}
.btno:hover{background:var(--bg);}
table{width:100%;border-collapse:collapse;font-size:12.5px;min-width:1180px;}
thead th{text-align:left;font-size:10px;font-weight:700;color:var(--dim);letter-spacing:0.06em;text-transform:uppercase;padding:0 20px 12px;border-bottom:1px solid var(--border);}
tbody tr{transition:background 0.13s;cursor:pointer;}
tbody tr:hover{background:rgba(0,0,0,0.02);}
tbody td{padding:16px 20px;border-bottom:1px solid rgba(0,0,0,0.04);vertical-align:middle;}
tbody tr:last-child td{border-bottom:none;}
.table-shell{overflow-x:auto;}
thead th:nth-child(1),tbody td:nth-child(1){min-width:260px;}
thead th:nth-child(2),tbody td:nth-child(2){min-width:220px;}
thead th:nth-child(3),tbody td:nth-child(3){min-width:120px;}
thead th:nth-child(4),tbody td:nth-child(4){min-width:120px;}
thead th:nth-child(5),tbody td:nth-child(5){min-width:210px;}
thead th:nth-child(6),tbody td:nth-child(6){min-width:260px;}
.sc2{display:flex;align-items:center;gap:14px;}
.savwrap{position:relative;width:28px;height:28px;flex-shrink:0;}
.sav{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;font-size:9.5px;font-weight:800;flex-shrink:0;}
.savimg{width:28px;height:28px;border-radius:8px;object-fit:cover;display:block;flex-shrink:0;background:var(--bg);}
.savfallback{position:absolute;inset:0;}
.sname{font-size:12.5px;font-weight:700;}.semail{font-size:10.5px;color:var(--dim);}
.rprow{display:flex;align-items:center;gap:16px;min-width:190px;}
.rptrack{flex:1;height:4px;background:var(--bg);border-radius:999px;overflow:hidden;}
.rpfill{height:100%;border-radius:999px;background:var(--accent);}
.ttag{padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700;}
.ta{background:var(--gbg);color:var(--green);}
.ti{background:rgba(0,0,0,0.05);color:var(--sub);}
.tf{background:var(--rbg);color:var(--red);}
.tbtn{font-size:10.5px;font-weight:700;border:none;padding:7px 12px;border-radius:7px;cursor:pointer;font-family:inherit;transition:all 0.14s;min-width:68px;}
.row-actions{display:flex;align-items:center;gap:12px;position:relative;flex-wrap:wrap;}
.status-pop{position:relative;}
.status-trigger{display:inline-flex;align-items:center;gap:6px;background:var(--surface);border:1px solid var(--border);color:var(--sub);}
.status-trigger:hover{background:var(--bg);color:var(--text);}
.status-dot{width:6px;height:6px;border-radius:50%;background:currentColor;}
.status-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:134px;background:var(--surface);border:1px solid var(--border);border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,0.12);padding:6px;z-index:20;}
.status-item{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;background:transparent;border:none;border-radius:8px;padding:8px 10px;font-size:11px;font-weight:700;color:var(--sub);cursor:pointer;font-family:inherit;text-align:left;transition:all 0.14s;}
.status-item:hover{background:var(--bg);color:var(--text);}
.status-item.current-active{color:var(--green);}
.status-item.current-inactive{color:var(--red);}
.status-check{font-size:10px;color:var(--dim);}
.status-note{padding:8px 10px;font-size:10.5px;font-weight:700;color:var(--orange);line-height:1.5;}
.sync-inner{flex:1;overflow-y:auto;padding:22px 26px 80px;}
.modebtn{padding:11px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;transition:all 0.18s;width:100%;}
.fpill{padding:5px 11px;border-radius:20px;font-size:11px;font-weight:700;cursor:pointer;transition:all 0.15s;border:1px solid var(--border);background:var(--surface);color:var(--sub);font-family:inherit;}
.fpill:hover{border-color:rgba(0,0,0,0.16);color:var(--text);}
.fpill.on{background:var(--text);color:#fff;border-color:var(--text);}
.rpfield{width:100%;background:var(--bg);border:1px solid var(--border);color:var(--text);border-radius:9px;padding:11px 13px;font-size:14px;outline:none;transition:all 0.18s;font-family:inherit;font-weight:600;}
.rpfield:focus{border-color:rgba(0,85,204,0.4);box-shadow:0 0 0 3px var(--aglow);background:var(--surface);}
.applybtn{width:100%;padding:13px;border-radius:9px;border:none;background:var(--text);color:#fff;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:7px;transition:all 0.2s;letter-spacing:0.02em;}
.applybtn:hover{background:#2a2a2c;transform:translateY(-2px);box-shadow:0 6px 20px rgba(0,0,0,0.16);}
.gsfoot{position:absolute;bottom:0;left:0;right:0;padding:12px 24px;background:rgba(255,255,255,0.9);backdrop-filter:blur(18px);border-top:1px solid var(--border);}
.gsbtn{width:100%;padding:12px;border-radius:9px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:7px;transition:all 0.18s;}
.gsbtn:hover{background:var(--bg);border-color:rgba(0,0,0,0.14);box-shadow:0 2px 10px rgba(0,0,0,0.06);}
.nitem{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border-radius:12px;cursor:pointer;transition:background 0.14s;margin-bottom:6px;}
.nitem.unread{background:rgba(0,85,204,0.04);border:1px solid rgba(0,85,204,0.1);}
.nitem:not(.unread){background:var(--surface);border:1px solid var(--border);}
.nitem:hover{box-shadow:0 3px 14px rgba(0,0,0,0.07);}
.nico{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;flex-shrink:0;font-size:16px;}
.ntitle{font-size:13px;font-weight:700;margin-bottom:3px;}
.ndesc{font-size:11.5px;color:var(--sub);line-height:1.55;}
.ntime{font-size:10px;color:var(--dim);font-weight:600;margin-top:5px;}
.nudot{width:7px;height:7px;border-radius:50%;background:var(--accent);flex-shrink:0;margin-top:5px;}
.notif-del{width:30px;height:30px;border:none;border-radius:9px;background:rgba(217,43,43,0.08);color:var(--red);display:grid;place-items:center;cursor:pointer;transition:all 0.16s;font-family:inherit;}
.notif-del:hover{background:rgba(217,43,43,0.14);}
.darkcard{background:#1a1a1c;border:1px solid rgba(255,255,255,0.07);border-radius:var(--r);padding:20px;transition:box-shadow 0.22s;}
.darkcard:hover{box-shadow:0 6px 28px rgba(0,0,0,0.25);}
.dclbl{font-size:10px;font-weight:700;color:#6a6a70;letter-spacing:0.07em;text-transform:uppercase;}
.dcn{font-size:26px;font-weight:800;letter-spacing:-0.8px;color:#f0f0f2;line-height:1;}
.dcl{font-size:10px;color:#6a6a70;font-weight:600;margin-top:3px;}
.moverlay{position:fixed;inset:0;background:rgba(0,0,0,0.2);backdrop-filter:blur(14px);z-index:100;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity 0.2s;}
.moverlay.open{opacity:1;pointer-events:all;}
.modal{background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:26px;width:420px;max-width:94vw;box-shadow:0 24px 80px rgba(0,0,0,0.14);transform:scale(0.94) translateY(14px);transition:all 0.24s cubic-bezier(.34,1.3,.64,1);}
.moverlay.open .modal{transform:scale(1) translateY(0);}
.modal h3{font-size:17px;font-weight:800;letter-spacing:-0.3px;margin-bottom:5px;}
.modal .msub{font-size:12px;color:var(--sub);line-height:1.6;margin-bottom:18px;}
.macts{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;}
.minput{width:100%;background:var(--bg);border:1px solid var(--border);border-radius:9px;padding:10px 12px;font-size:13px;font-family:inherit;color:var(--text);outline:none;transition:all 0.18s;margin-bottom:10px;font-weight:500;}
.minput:focus{border-color:rgba(0,85,204,0.4);box-shadow:0 0 0 3px var(--aglow);background:var(--surface);}
select.minput{appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236a6a70' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;padding-right:32px;cursor:pointer;}
.mradiorow{display:flex;align-items:center;gap:9px;background:var(--bg);border:1px solid var(--border);border-radius:9px;padding:10px 12px;cursor:pointer;font-size:12px;font-weight:600;margin-bottom:6px;}
.mradiorow:hover{border-color:rgba(0,0,0,0.14);}
.mdivider{height:1px;background:var(--border);margin:14px 0;}
.msect{font-size:10.5px;font-weight:700;color:var(--dim);letter-spacing:0.06em;text-transform:uppercase;margin-bottom:8px;}
.vrow{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(0,0,0,0.04);}
.vrow:last-child{border-bottom:none;}
.vlbl{font-size:11px;font-weight:700;color:var(--dim);text-transform:uppercase;letter-spacing:0.05em;}
.vval{font-size:13px;font-weight:600;color:var(--text);}
.barcode-wrap{display:flex;align-items:center;gap:2px;height:44px;margin:10px 0;}
.bc-bar{height:100%;border-radius:1px;background:var(--text);}
.shrow{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(0,0,0,0.04);}
.shrow:last-child{border-bottom:none;}
.shico{width:28px;height:28px;border-radius:7px;background:var(--blue-bg);display:grid;place-items:center;font-size:12px;flex-shrink:0;}
.empty-state{padding:14px 0;color:var(--dim);font-size:11.5px;font-weight:600;text-align:center;}
.error-state{padding:14px 0;color:var(--red);font-size:11.5px;font-weight:700;text-align:center;line-height:1.6;}
.dfilter{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;}
.dsel{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;font-family:inherit;color:var(--text);outline:none;cursor:pointer;transition:all 0.16s;}
.dsel:focus{border-color:rgba(0,85,204,0.4);box-shadow:0 0 0 3px var(--aglow);}
.toasts{position:fixed;bottom:22px;right:22px;z-index:200;display:flex;flex-direction:column;gap:7px;}
.toast{background:rgba(26,26,28,0.94);backdrop-filter:blur(18px);border-radius:11px;padding:11px 15px;display:flex;align-items:center;gap:9px;font-size:12.5px;font-weight:600;color:#fff;transform:translateX(115%);transition:transform 0.32s cubic-bezier(.34,1.2,.64,1);min-width:230px;max-width:300px;box-shadow:0 8px 30px rgba(0,0,0,0.22);}
.toast.show{transform:translateX(0);}
.tico{width:24px;height:24px;border-radius:6px;display:grid;place-items:center;flex-shrink:0;font-size:12px;}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.fu{animation:fadeUp 0.26s ease both;}
@keyframes spin{to{transform:rotate(360deg)}}
.spinning{animation:spin 0.7s linear infinite;display:inline-block;}
.tsw{width:36px;height:20px;border-radius:20px;background:var(--dim);cursor:pointer;transition:background 0.2s;position:relative;flex-shrink:0;}
.tsw.on{background:var(--green);}
.tsw-dot{width:16px;height:16px;border-radius:50%;background:#fff;position:absolute;top:2px;left:2px;transition:all 0.2s;}
.tsw.on .tsw-dot{left:18px;}
.filter-chip{display:none;align-items:center;gap:6px;border-radius:20px;padding:5px 12px;font-size:11.5px;font-weight:700;}
@media (max-width: 980px){
  .row-actions{min-width:190px;}
}
`;
