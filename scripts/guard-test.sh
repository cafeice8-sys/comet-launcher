#!/usr/bin/env bash
# CI: ทดสอบว่า Forge 1.20.1 โหลดมอดที่ล็อก (.cmx) ผ่าน comet-guard ได้เหมือนไฟล์ .jar ปกติ
set -u
WS="$GITHUB_WORKSPACE"
GUARD=$(ls "$WS"/guard-mod/build/libs/comet-guard-*.jar | head -1)
T="$RUNNER_TEMP/guardtest"
rm -rf "$T"; mkdir -p "$T"; cd "$T"
curl -sfL -o installer.jar https://maven.minecraftforge.net/net/minecraftforge/forge/1.20.1-47.4.29/forge-1.20.1-47.4.29-installer.jar || { echo "::error::forge installer download failed"; exit 1; }
node "$WS/scripts/guard-test-prep.js" "$T/plain" "$T/locked" "$T/key.b64" || exit 1

run_server() { # $1 = name, $2 = mode(plain|vault)
  local D="$T/$1"
  mkdir -p "$D" && cd "$D"
  java -jar "$T/installer.jar" --installServer . > install.log 2>&1 || { echo "::error::forge server install failed"; tail -20 install.log; return 1; }
  echo "eula=true" > eula.txt
  echo "-Dforge.logging.marker.scan=ACCEPT -Dforge.logging.console.level=info" >> user_jvm_args.txt
  printf 'online-mode=false\nserver-port=25599\nlevel-type=minecraft\\:flat\n' > server.properties
  mkdir -p mods
  if [ "$2" = plain ]; then cp "$T"/plain/*.jar mods/; else
    cp "$GUARD" mods/
    for f in "$T"/plain/*.jar; do [ -f "$T/locked/$(basename "$f").cmx" ] || cp "$f" mods/; done
    mkdir -p .comet/vault && cp "$T"/locked/*.cmx .comet/vault/
    node "$WS/scripts/guard-keyserver.js" "$T/key.b64" "$D/guard.addr" & sleep 1
    export COMET_GUARD=$(cat "$D/guard.addr")
  fi
  rm -f fifo; mkfifo fifo
  (sleep 2; for i in $(seq 1 240); do if grep -q 'Done (' logs/latest.log 2>/dev/null; then echo stop; break; fi; if ls crash-reports/*.txt >/dev/null 2>&1; then break; fi; sleep 1; done; sleep 20) > fifo &
  timeout 300 bash ./run.sh nogui < fifo > console.log 2>&1
  echo "exit=$?"
  unset COMET_GUARD
  cd "$T"
}

run_server plain plain
run_server vault vault

found() { grep -oE "Found mod file [^ ]+ of type [A-Z]+" "$T/$1/logs/debug.log" 2>/dev/null | awk '{print $4}' | sort -u; }
found plain > plain.txt; found vault > vault.txt
echo "--- plain mods"; cat plain.txt; echo "--- vault mods"; cat vault.txt
grep -h "CometGuard" "$T/vault/logs/debug.log" | head -20
P_DONE=$(grep -c 'Done (' "$T/plain/logs/latest.log" 2>/dev/null); V_DONE=$(grep -c 'Done (' "$T/vault/logs/latest.log" 2>/dev/null)
echo "::notice title=guard test::plain done=$P_DONE vault done=$V_DONE plainMods=$(wc -l < plain.txt) vaultMods=$(grep -vc '^comet-guard' vault.txt)"
MISSING=$(comm -23 plain.txt <(grep -v '^comet-guard' vault.txt))
if [ -n "$MISSING" ]; then echo "::error title=guard::not loaded from vault: $(echo $MISSING)"; fi
for d in plain vault; do
  if [ -d "$T/$d/crash-reports" ]; then echo "::warning title=$d crash::$(grep -m3 -E 'Description|Exception|Caused' $T/$d/crash-reports/*.txt | tr '\n' ' ' | cut -c1-600)"; fi
  grep -m5 -E "ERROR|Exception" "$T/$d/logs/latest.log" | cut -c1-300 | while IFS= read -r l; do echo "::warning title=$d log::$l"; done
done
[ -z "$MISSING" ] && [ "$V_DONE" -ge "$P_DONE" ]
