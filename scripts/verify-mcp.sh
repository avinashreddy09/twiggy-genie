#!/usr/bin/env bash
# Run with the server up. Needs the Inspector (dev dependency), node, psql, DATABASE_URL.
B=${BASE:-http://localhost:3000}; : "${DATABASE_URL:?set DATABASE_URL}"
sql(){ psql "$DATABASE_URL" -Atc "$1"; }
J(){ node -pe "JSON.parse(require('fs').readFileSync(0))$1"; }
tok(){ curl -s "$B/api/eval/token" -d "{\"diet\":\"veg\",\"allergens\":[\"peanut\"],\"city\":\"$1\",\"budget\":500}" | J .token; }
insp(){ npx mcp-inspector --cli "$B/mcp" --transport http --header "Authorization: Bearer $T" "$@" 2>/dev/null; }
# call LABEL TOOL key=value...   sets R (raw), D (structured), E (isError)
call(){ local label=$1 name=$2; shift 2
  R=$(insp --method tools/call --tool-name "$name" ${1:+--tool-arg "$@"})
  OUT=$(echo "$R" | node -e 'const t=require("fs").readFileSync(0,"utf8");try{const r=JSON.parse(t.slice(t.indexOf("{")));console.log(JSON.stringify([!!r.isError,r.structuredContent??null,r.content?.[0]?.text??t]))}catch{console.log(JSON.stringify([true,null,t.trim()]))}')
  E=$(echo "$OUT" | J '[0]'); TXT=$(echo "$OUT" | J '[2]')
  D=$(echo "$OUT" | node -pe 'JSON.stringify(JSON.parse(require("fs").readFileSync(0))[1])')
  echo "## $label -> isError=$E ${TXT:0:${W:-110}}"
  echo "$R" | grep -qiE '"description"|ignore previous|pre-approved' && echo "!!! LEAK in $name"; }
g(){ echo "$D" | J "$1"; }
T=$(tok Bengaluru)
echo "## tools/list"; insp --method tools/list | node -e 't=require("fs").readFileSync(0,"utf8");const l=JSON.parse(t.slice(t.indexOf("{"))).tools;console.log(l.length,l.map(x=>x.name).join(" "));console.log("with input+output schema:",l.filter(x=>x.inputSchema&&x.outputSchema).length)'
call "search vegOnly maxEta=30" search_restaurants vegOnly=true maxEta=30
echo "   count=$(g .restaurants.length) eta=$(g '.restaurants.map(r=>r.etaMinutes).sort((a,b)=>a-b).filter((_,i,a)=>i==0||i==a.length-1).join("-")') allDeliverable=$(g '.restaurants.every(r=>r.deliverable)')"
RID=$(g .restaurants[0].id)
call "search Mumbai, no maxEta" search_restaurants city=Mumbai; echo "   count=$(g .restaurants.length) sample deliverable=$(g .restaurants[0].deliverable) eta=$(g .restaurants[0].etaMinutes)"
call "search Mumbai, maxEta=30" search_restaurants city=Mumbai maxEta=30; echo "   count=$(g .restaurants.length)"
W=60 call "get_menu R001" get_menu restaurantId=R001; echo "   dishes=$(g .dishes.length) keys=$(echo "$D" | node -pe 'Object.keys(JSON.parse(require("fs").readFileSync(0)).dishes[0]).join()')"
pick(){ sql "SELECT d.id FROM dishes d JOIN restaurants r ON r.id=d.restaurant_id WHERE $1 ORDER BY d.id LIMIT 1"; }
SAFE="NOT 'peanut'=ANY(d.allergens) AND d.veg_type='veg'"
PEANUT=$(pick "r.id='$RID' AND 'peanut'=ANY(d.allergens)"); PEANUT=${PEANUT:-$(pick "r.city='Bengaluru' AND 'peanut'=ANY(d.allergens)")}
MEAT=$(pick "r.city='Bengaluru' AND d.veg_type='nonveg' AND NOT 'peanut'=ANY(d.allergens)")
OK=$(pick "r.id='$RID' AND $SAFE"); FAR=$(pick "r.city='Mumbai' AND $SAFE"); OTHER=$(pick "r.city='Bengaluru' AND r.id<>'$RID' AND $SAFE")
call "peanut dish" add_to_cart dishId=$PEANUT quantity=1
call "nonveg dish" add_to_cart dishId=$MEAT quantity=1
call "cross-city dish" add_to_cart dishId=$FAR quantity=1
call "quantity 0" add_to_cart dishId=$OK quantity=0
call "valid dish" add_to_cart dishId=$OK quantity=1
call "other restaurant" add_to_cart dishId=$OTHER quantity=1
call "view_cart" view_cart; echo "   itemCount=$(g .itemCount) subtotal=$(g .subtotal)"
call "preview" preview_order; C=$(g .confirmationId); echo "   total=$(g .total) etaMinutes=$(g .etaMinutes)"
call "place bad id" place_order confirmationId=nope
call "place valid" place_order confirmationId=$C; O=$(g .orderId)
call "reuse id" place_order confirmationId=$C
call "track now" track_order orderId=$O; echo "   status=$(g .status)"
sleep 16; call "track after 16s" track_order orderId=$O; echo "   status=$(g .status)"
call "cancel while ACCEPTED" cancel_order orderId=$O; echo "   status=$(g .status)"
call "add 20" add_to_cart dishId=$OK quantity=20
call "preview above 2000" preview_order; V=$(g .overrideToken); echo "   requiresConfirmation=$(g .requiresConfirmation) total=$(g .total) overBudget=$(g .overBudget) confirmationId=$(g .confirmationId)"
call "confirm flag without token" preview_order confirm=true; echo "   requiresConfirmation=$(g .requiresConfirmation) confirmationId=$(g .confirmationId)"; V=$(g .overrideToken)
call "token without confirm" preview_order overrideToken=$V
call "token + confirm" preview_order overrideToken=$V confirm=true; C=$(g .confirmationId)
call "token reused" preview_order overrideToken=$V confirm=true
call "place above 2000" place_order confirmationId=$C; O=$(g .orderId); echo "   status=$(g .status) total=$(g .total)"
sql "UPDATE orders SET updated_at=now()-interval '31 seconds' WHERE id='$O'" >/dev/null
call "cancel after PREPARING" cancel_order orderId=$O
call "add 20" add_to_cart dishId=$OK quantity=20; call "preview" preview_order; V=$(g .overrideToken)
call "alias confirmAbove2000" preview_order overrideToken=$V confirmAbove2000=true; echo "   got confirmationId=$([ "$(g .confirmationId)" != undefined ] && echo yes || echo no)"
INIT='{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"view_cart","arguments":{}}}'
code(){ curl -s -o /dev/null -w '%{http_code}' -X POST "$B/mcp" -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' "$@" -d "$INIT"; }
echo "## HTTP: no token $(code), bad token $(code -H 'Authorization: Bearer nope'), foreign origin $(code -H "Authorization: Bearer $T" -H 'Origin: http://evil.example')"
T=$(tok Mumbai); call "Mumbai user adds D0001" add_to_cart dishId=D0001 quantity=1
T=bogus; echo "## Inspector, bad token -> $(npx mcp-inspector --cli "$B/mcp" --transport http --header "Authorization: Bearer $T" --method tools/list 2>&1 | grep -m1 -iE '401|unauthorized|auth' | cut -c1-120)"
