// The Underrated page, picked by hand. One owner/repo per line, and it has to be in catalog.txt.
// Add a line to put a tool on the page, delete one to take it off.
// The first tool of each group is the one shown under "Start here". The page sorts tools into groups
// by their category in catalog.txt; the # lines are only here to make this list easier to read.
window.UNDERRATED = `
# AI helpers
homeassistant-ai/ha-mcp
asheshgoplani/agent-deck
generalaction/emdash
microsoft/apm
openclaw/mcporter
taylorwilsdon/google_workspace_mcp
callstack/agent-device
agavra/tuicr
logancyang/obsidian-copilot
openclaw/Peekaboo
samuelgursky/davinci-resolve-mcp
agent-of-empires/agent-of-empires
matt1398/claude-devtools
KnockOutEZ/wigolo

# AI memory and cost
yvgude/lean-ctx
Javis603/token-monitor
xiufengsun/TokenTracker
repowise-dev/repowise
basicmachines-co/basic-memory
MinishLab/semble
doobidoo/mcp-memory-service
vitali87/code-graph-rag

# AI safety
superradcompany/microsandbox
smol-machines/smolvm
nolabs-ai/nono
stacklok/toolhive
PrismorSec/prismor
eugene1g/agent-safehouse

# Design and video
getopenscreen/openscreen
OpenShot/openshot-qt
LykosAI/StabilityMatrix
JannisX11/blockbench
pencil2d/pencil
WyattBlue/auto-editor
tmoroney/auto-subs
duongductrong/Snapzy
mcmonkeyprojects/SwarmUI
gkurt/tegaki

# Terminal
topgrade-rs/topgrade
htop-dev/htop
svenstaro/miniserve
alexpasmantier/television
ducaale/xh
productdevbook/port-killer
domcyrus/rustnet
matthart1983/netwatch

# Build and launch
metalbear-co/mirrord
podman-desktop/podman-desktop
fallow-rs/fallow
xpf0000/FlyEnv
gitify-app/gitify
zizmorcore/zizmor
dagucloud/dagu
ChangemakerStudios/Papercut-SMTP
skyhook-io/radar
mockoon/mockoon
wfxr/forgit
flawiddsouza/Restfox
AmanVarshney01/create-better-t-stack
psviderski/uncloud

# Data
TabularisDB/tabularis
HeidiSQL/HeidiSQL
pawelsalawa/letos
growthbook/growthbook
tconbeer/harlequin
baserow/baserow
clidey/whodb
Swetrix/swetrix

# Everyday
pbek/QOwnNotes
AutoDarkMode/Windows-Auto-Night-Mode
CrossPaste/crosspaste-desktop
thewh1teagle/vibe
Kunzisoft/KeePassDX
julyx10/lap
onionshare/onionshare
torakiki/pdfsam
go-vikunja/vikunja
mtkennerly/ludusavi
cyanfish/naps2
runtipi/runtipi
simonoppowa/OpenNutriTracker
abhinavxd/libredesk
`.split("\n").filter((line) => line && !line.startsWith("#"));
