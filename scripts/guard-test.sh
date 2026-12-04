#!/usr/bin/env bash
# CI: ทดสอบว่า Forge 1.20.1 โหลดมอดที่ล็อก (.cmx) ผ่าน comet-guard ได้เหมือนไฟล์ .jar ปกติ
set -u
WS="$GITHUB_WORKSPACE"
GUARD=$(ls "$WS"/guard-mod/build/libs/comet-guard-*.jar | head -1)
T="$RUNNER_TEMP/guardtest"
rm -rf "$T"; mkdir -p "$T/base"; cd "$T"
curl -sfL -o installer.jar https://maven.minecraftforge.net/net/minecraftforge/forge/1.20.1-47.4.29/forge-1.20.1-47.4.29-installer.jar || { echo "::error::forge installer download failed"; exit 1; }
node "$WS/scripts/guard-test-prep.js" "$T/plain" "$T/locked" "$T/key.b64" || exit 1
(cd base && java -jar "$T/installer.jar" --installServer . > install.log 2>&1) || { echo "::error::forge server install failed"; exit 1; }
printf '\n-Dforge.logging.marker.scan=ACCEPT\n' >> base/user_jvm_args.txt
echo "eula=true" > base/eula.txt
printf 'online-mode=false\nserver-port=25599\nlevel-type=minecraft\\:flat\n' > base/server.properties

run_server() { # $1 = name, $2 = mode(plain|vault)
  local D="$T/run-$1"
  rm -rf "$D"; cp -r "$T/base" "$D"; cd "$D"
  mkdir -p mods
  if [ "$2" = plain ]; then cp "$T"/plain/*.jar mods/ 2>/dev/null; else
    cp "$GUARD" mods/
    for f in "$T"/plain/*.jar; do [ -f "$f" ] && { [ -f "$T/locked/$(basename "$f").cmx" ] || cp "$f" mods/; }; done
    mkdir -p .comet/vault && cp "$T"/locked/*.cmx .comet/vault/
    node "$WS/scripts/guard-keyserver.js" "$T/key.b64" "$D/guard.addr" > "$D/keyserver.log" 2>&1 &
    KSPID=$!
    for i in $(seq 1 50); do [ -s "$D/guard.addr" ] && break; sleep 0.2; done
    export COMET_GUARD=$(cat "$D/guard.addr")
    if (exec 3<>/dev/tcp/127.0.0.1/${COMET_GUARD%%:*}) 2>/dev/null; then echo "keyserver listening"; else echo "::warning title=keyserver::not listening before start"; fi
  fi
  rm -f fifo; mkfifo fifo
  (sleep 2; for i in $(seq 1 240); do if grep -q 'Done (' logs/latest.log 2>/dev/null; then echo stop; break; fi; if ls crash-reports/*.txt >/dev/null 2>&1; then break; fi; sleep 1; done; sleep 20) > fifo &
  timeout 300 bash ./run.sh nogui < fifo > console.log 2>&1
  echo "$1 exit=$?"
  if [ "$2" = vault ]; then
    kill -0 $KSPID 2>/dev/null && echo "keyserver still alive" || echo "keyserver exited"
    cat "$D/keyserver.log"
  fi
  unset COMET_GUARD
  cd "$T"
}

# ตัดมอดที่เป็นฝั่ง client อย่างเดียวออก (เปิดบนเซิร์ฟไม่ได้อยู่แล้ว)
for attempt in 1 2 3 4 5 6; do
  run_server plain plain
  grep -q 'Done (' "$T/run-plain/logs/latest.log" 2>/dev/null && break
  IDS=$(grep -ohE "ModID: [A-Za-z0-9_]+" "$T/run-plain/logs/latest.log" | awk '{print $2}' | sort -u | tr '\n' ' ')
  [ -z "$IDS" ] && break
  echo "client-only: $IDS"
  echo "::notice title=attempt $attempt::client-only modids: $IDS"
  node "$WS/scripts/guard-test-prep.js" --exclude "$T/plain" "$T/locked" "$T/excluded" $IDS
done
run_server vault vault

found() { grep -oE "Found mod file [^ ]+ of type [A-Z]+" "$T/run-$1/logs/debug.log" 2>/dev/null | awk '{print $4}' | sort -u; }
found plain > plain.txt; found vault > vault.txt
echo "--- plain mods"; cat plain.txt; echo "--- vault mods"; cat vault.txt
grep -h "CometGuard" "$T/run-vault/logs/latest.log"
P_DONE=$(grep -c 'Done (' "$T/run-plain/logs/latest.log" 2>/dev/null); V_DONE=$(grep -c 'Done (' "$T/run-vault/logs/latest.log" 2>/dev/null)
LOCKED=$(ls "$T"/locked/*.cmx 2>/dev/null | wc -l)
UNLOCK=$(grep -ohE "unlocked [0-9]+ protected" "$T/run-vault/logs/latest.log" | awk '{print $2}')
echo "::notice title=guard test::locked=$LOCKED unlocked=${UNLOCK:-0} plain done=$P_DONE vault done=$V_DONE plainMods=$(wc -l < plain.txt) vaultMods=$(wc -l < vault.txt) excluded=$(ls "$T/excluded" 2>/dev/null | tr '\n' ' ')"
echo "::notice title=mod lists::plain=[$(tr '\n' ' ' < plain.txt)] vault=[$(tr '\n' ' ' < vault.txt)] plainDir=[$(ls "$T/plain" | tr '\n' ' ')]"
grep -h "CometGuard" "$T/run-vault/logs/latest.log" | head -3 | cut -c1-300 | while IFS= read -r l; do echo "::warning title=guard log::$l"; done
MISSING=$(comm -23 plain.txt <(grep -v '^comet-guard' vault.txt))
[ -n "$MISSING" ] && echo "::error title=guard::not loaded from vault: $(echo $MISSING)"
if ls "$T"/run-vault/crash-reports/*.txt >/dev/null 2>&1; then echo "::warning title=vault crash::$(grep -m4 -E 'Description|Exception|Caused' $T/run-vault/crash-reports/*.txt | tr '\n' ' ' | cut -c1-700)"; fi
[ "$LOCKED" -gt 0 ] && [ "${UNLOCK:-0}" = "$LOCKED" ] && [ -z "$MISSING" ] && [ "$V_DONE" -ge 1 ] && [ "$P_DONE" -ge 1 ]
