#!/usr/bin/env bash
# Relevé de charge du VPS, en LECTURE SEULE : rien n'est installé, modifié ni redémarré.
# Lancé en root par .github/workflows/charge-vps.yml (bash -s via SSH).
# Le dépôt est PUBLIC, les journaux de l'Action aussi : on n'affiche que des chiffres
# agrégés (jamais d'adresse IP, de chemin de page ou de contenu de requête).
set -u
export LC_ALL=C

echo "=== Système ==="
. /etc/os-release 2>/dev/null && echo "OS : ${PRETTY_NAME:-?}"
echo "Processeurs : $(nproc) ($(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2- | sed 's/^ *//'))"
echo "Allumé depuis : $(uptime -p)"
echo "Charge (1/5/15 min) : $(cut -d' ' -f1-3 /proc/loadavg)"
free -m
df -h / | tail -n +1
echo "Inodes / : $(df -i / | awk 'NR==2{print $5}')"
for d in /var/log /var/www /var/lib /opt /home /root; do
  [ -d "$d" ] && printf '  %-10s %s\n' "$d" "$(du -sh "$d" 2>/dev/null | cut -f1)"
done
command -v journalctl >/dev/null && echo "Journal systemd : $(journalctl --disk-usage 2>/dev/null | grep -oE '[0-9.]+[KMGT]?B? in the file' | head -n1 | sed 's/ in the file//')"

echo
echo "=== Processus les plus gourmands (mémoire) ==="
ps -eo rss=,pcpu=,comm= --sort=-rss | head -n 8 | awk '{printf "  %6.0f Mo  %5s %% CPU  %s\n", $1/1024, $2, $3}'

echo
echo "=== Services ==="
for s in nginx apache2 caboche pm2-plein mariadb mysql $(systemctl list-units --type=service --no-legend 'php*-fpm*' 2>/dev/null | awk '{print $1}'); do
  s=${s%.service}
  systemctl cat "$s" >/dev/null 2>&1 || continue
  st=$(systemctl is-active "$s" 2>/dev/null)
  nr=$(systemctl show -p NRestarts --value "$s" 2>/dev/null)
  since=$(systemctl show -p ActiveEnterTimestamp --value "$s" 2>/dev/null)
  echo "  $s : $st, redémarrages auto : ${nr:-?}, actif depuis : ${since:-?}"
done
PM2=/opt/node24/bin/pm2
if [ -x "$PM2" ] && id plein >/dev/null 2>&1; then
  (cd /home/plein && timeout 30 runuser -u plein -- env PATH="/opt/node24/bin:$PATH" HOME=/home/plein \
    pm2 jlist 2>/dev/null) > /tmp/charge-pm2.json || true
fi

echo
echo "=== Analyse détaillée ==="
if ! command -v python3 >/dev/null; then
  echo "python3 absent : analyse du trafic impossible sans rien installer."
  echo "CHARGE_JSON={\"erreur\":\"python3 absent\"}"
  exit 0
fi
nginx -T 2>/dev/null > /tmp/charge-nginx.txt || true
journalctl -k --since "-7 days" --no-pager -q 2>/dev/null | grep -ciE 'out of memory|oom-kill|killed process' > /tmp/charge-oom.txt || true
journalctl --list-boots --no-pager -q 2>/dev/null > /tmp/charge-boots.txt || true

python3 - <<'PY'
import glob, gzip, json, os, re, subprocess, time
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

R = {"date": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")}
def lire(p):
    try:
        with open(p) as f: return f.read()
    except Exception: return ""

# --- Système : moyennes depuis le démarrage (aucun outil installé, donc pas d'historique minute par minute)
up = float(lire("/proc/uptime").split()[0])
R["uptime_jours"] = round(up / 86400, 1)
R["cpu_n"] = os.cpu_count()
la = lire("/proc/loadavg").split()
R["charge"] = [float(x) for x in la[:3]]
cpu = [int(x) for x in lire("/proc/stat").splitlines()[0].split()[1:]]
tot = sum(cpu[:8]) or 1
R["cpu_depuis_demarrage_pct"] = {
    "utilise": round(100 * (tot - cpu[3] - cpu[4] - cpu[7]) / tot, 1),
    "attente_disque": round(100 * cpu[4] / tot, 1),
    "vole_par_hebergeur": round(100 * cpu[7] / tot, 1),
}
# Mesure instantanée sur 5 s
def snap():
    c = [int(x) for x in lire("/proc/stat").splitlines()[0].split()[1:]]
    return c
a = snap(); time.sleep(5); b = snap()
d = [y - x for x, y in zip(a, b)]; t = sum(d[:8]) or 1
R["cpu_5s_pct"] = {"utilise": round(100 * (t - d[3] - d[4] - d[7]) / t, 1),
                   "attente_disque": round(100 * d[4] / t, 1),
                   "vole_par_hebergeur": round(100 * d[7] / t, 1)}
mem = {l.split(":")[0]: int(l.split()[1]) for l in lire("/proc/meminfo").splitlines() if l.split()}
R["ram_mo"] = {"totale": mem["MemTotal"] // 1024, "disponible": mem["MemAvailable"] // 1024,
               "utilisee_pct": round(100 * (1 - mem["MemAvailable"] / mem["MemTotal"]), 1)}
R["swap_mo"] = {"total": mem.get("SwapTotal", 0) // 1024,
                "utilise": (mem.get("SwapTotal", 0) - mem.get("SwapFree", 0)) // 1024}
vm = {l.split()[0]: int(l.split()[1]) for l in lire("/proc/vmstat").splitlines() if l.split()}
R["swap_pages_depuis_demarrage"] = {"entrees": vm.get("pswpin", 0), "sorties": vm.get("pswpout", 0)}
psi = {}
for k in ("cpu", "memory", "io"):
    s = lire(f"/proc/pressure/{k}")
    m = re.search(r"some avg10=([\d.]+) avg60=([\d.]+) avg300=([\d.]+) total=(\d+)", s)
    if m:
        psi[k] = {"avg300": float(m.group(3)), "depuis_demarrage_pct": round(int(m.group(4)) / 1e6 / up * 100, 2)}
R["pression"] = psi
st = os.statvfs("/")
R["disque"] = {"total_go": round(st.f_blocks * st.f_frsize / 1e9, 1),
               "libre_go": round(st.f_bavail * st.f_frsize / 1e9, 1),
               "utilise_pct": round(100 * (1 - st.f_bavail / st.f_blocks), 1)}
# Réseau depuis le démarrage (interface principale = celle qui a le plus échangé)
best = None
for l in lire("/proc/net/dev").splitlines()[2:]:
    n, v = l.split(":", 1); n = n.strip(); v = v.split()
    if n == "lo": continue
    rx, tx = int(v[0]), int(v[8])
    if not best or rx + tx > best[1] + best[2]: best = (n, rx, tx)
if best:
    j = max(up / 86400, 1e-6)
    R["reseau_go_par_jour"] = {"recu": round(best[1] / 1e9 / j, 2), "envoye": round(best[2] / 1e9 / j, 2)}
try: R["oom_7j"] = int(lire("/tmp/charge-oom.txt").strip() or 0)
except ValueError: R["oom_7j"] = None
boots = []
for l in lire("/tmp/charge-boots.txt").splitlines():
    m = re.search(r"\w{3} (\d{4}-\d\d-\d\d \d\d:\d\d)", l)
    if m: boots.append(m.group(1))
R["demarrages_connus"] = boots[-6:]

# --- Services : pm2
try:
    pm = json.loads(lire("/tmp/charge-pm2.json") or "[]")
    R["pm2"] = [{"nom": p["name"], "etat": p["pm2_env"]["status"], "redemarrages": p["pm2_env"].get("restart_time"),
                 "ram_mo": round(p["monit"]["memory"] / 1048576), "cpu_pct": p["monit"]["cpu"]} for p in pm]
except Exception:
    R["pm2"] = None

# --- Trafic nginx par site sur 7 jours
conf = lire("/tmp/charge-nginx.txt")
carte = {}
for bloc in re.split(r"\n\s*server\s*\{", conf)[1:]:
    noms = re.search(r"server_name\s+([^;]+);", bloc)
    acc = re.search(r"access_log\s+(\S+?)[\s;]", bloc)
    if noms and acc and acc.group(1) != "off":
        nom = noms.group(1).split()[0]
        if nom not in ("_", "localhost"):
            carte.setdefault(acc.group(1), nom)
fichiers = defaultdict(list)
for f in sorted(set(glob.glob("/var/log/nginx/*access*.log*")) | set(sum((glob.glob(k + "*") for k in carte), []))):
    base = re.sub(r"(\.\d+)?(\.gz)?$", "", f)
    fichiers[carte.get(base, os.path.basename(base))].append(f)
LIGNE = re.compile(r'^\S+ \S+ \S+ \[([^\]]+)\] "(\S+) ([^ "]*)[^"]*" (\d{3}) (\d+|-)(?: "[^"]*" "([^"]*)")?(.*)$')
STATIQUE = re.compile(r"\.(css|js|mjs|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|map|mp4|webm|json|xml|txt)(\?|$)", re.I)
ROBOT = re.compile(r"bot|crawl|spider|slurp|curl|wget|python|go-http|scan|headless|monitor|uptime|facebookexternalhit|preview", re.I)
limite = datetime.now(timezone.utc) - timedelta(days=7)
# Depuis l'ajout du format « parsite », chaque ligne finit par « nom-du-site temps » :
# on range alors par nom de site ; sinon (anciennes lignes) par fichier de journal.
FIN = re.compile(r"^\s+(\S+)\s+(\d+\.\d{3})\s*$")
stats = defaultdict(lambda: {"n": 0, "pages": 0, "robots": 0, "e5": 0, "e4": 0, "octets": 0,
                             "jours": Counter(), "minutes": Counter(), "temps": []})
for site, fs in fichiers.items():
    for f in fs:
        try:
            op = gzip.open if f.endswith(".gz") else open
            with op(f, "rt", errors="replace") as h:
                for l in h:
                    m = LIGNE.match(l.rstrip("\n"))
                    if not m: continue
                    try: dt = datetime.strptime(m.group(1), "%d/%b/%Y:%H:%M:%S %z")
                    except ValueError: continue
                    if dt < limite: continue
                    fin = FIN.match(m.group(7) or "")
                    cle = site if not site.endswith(".log") else "tous sites (avant le tri par site)"
                    if fin:
                        hote = fin.group(1).lower().split(":")[0]
                        cle = hote[4:] if hote.startswith("www.") else hote
                        if not re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}", cle): cle = "autre (IP ou nom inconnu)"
                    x = stats[cle]
                    x["n"] += 1
                    code = int(m.group(4)); ua = m.group(6) or ""
                    x["octets"] += int(m.group(5)) if m.group(5).isdigit() else 0
                    if code >= 500: x["e5"] += 1
                    elif code >= 400: x["e4"] += 1
                    if ROBOT.search(ua): x["robots"] += 1
                    elif m.group(2) == "GET" and code < 400 and not STATIQUE.search(m.group(3)) and "/socket.io/" not in m.group(3):
                        x["pages"] += 1
                    x["jours"][dt.strftime("%m-%d")] += 1
                    x["minutes"][dt.strftime("%m-%d %H:%M")] += 1
                    if fin: x["temps"].append(float(fin.group(2)))
        except Exception:
            continue
trafic = {}
for cle, x in stats.items():
    pic = x["minutes"].most_common(1)[0]
    y = {"requetes_7j": x["n"], "pages_vues_humaines_7j": x["pages"], "robots_7j": x["robots"],
         "erreurs_5xx": x["e5"], "erreurs_4xx": x["e4"], "mo_envoyes": round(x["octets"] / 1e6, 1),
         "par_jour": dict(sorted(x["jours"].items())), "pic_par_minute": pic[1], "pic_quand": pic[0] + " UTC"}
    t = sorted(x["temps"])
    if t:
        y["temps_serveur_s"] = {"median": t[len(t) // 2], "p95": t[int(len(t) * .95)], "max": t[-1]}
    trafic[cle] = y
R["trafic_7j"] = dict(sorted(trafic.items(), key=lambda kv: -kv[1]["requetes_7j"]))

print(json.dumps(R, ensure_ascii=False, indent=1))
print("CHARGE_JSON=" + json.dumps(R, ensure_ascii=False, separators=(",", ":")))
PY
rm -f /tmp/charge-pm2.json /tmp/charge-nginx.txt /tmp/charge-oom.txt /tmp/charge-boots.txt
