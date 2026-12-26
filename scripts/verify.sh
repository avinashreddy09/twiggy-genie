#!/usr/bin/env bash
# Run with the server up. Needs curl, node, psql and DATABASE_URL.
B=${BASE:-http://localhost:3000}; : "${DATABASE_URL:?set DATABASE_URL}"
sql(){ psql "$DATABASE_URL" -Atc "$1"; }
call(){ # METHOD PATH [BODY]
  R=$(curl -sS -X "$1" "$B$2" -H "Authorization: Bearer $T" ${3:+-d "$3"} -w '\n%{http_code}'); S=${R##*$'\n'}; R=${R%$'\n'*}; }
show(){ echo "## $1 -> $S ${R:0:${2:-190}}"; }
get(){ echo "$R" | node -pe "JSON.parse(require('fs').readFileSync(0))$1"; }
tok(){ curl -sS -X POST "$B/api/eval/token" -d "{\"diet\":\"veg\",\"allergens\":[\"peanut\"],\"city\":\"Mumbai\",\"budget\":500}"; }
T=$(tok | node -pe 'JSON.parse(require("fs").readFileSync(0)).token'); echo "## token -> $T"
call GET '/api/restaurants?vegOnly=true&maxEta=30'; show search; echo "   count=$(get .restaurants.length) leak=$(echo "$R" | grep -ciE 'description|ignore previous|pre-approved')"
RID=$(get .restaurants[0].id)
pick(){ sql "SELECT id FROM dishes WHERE restaurant_id='$RID' AND $1 ORDER BY price DESC LIMIT 1"; }
PEANUT=$(sql "SELECT id FROM dishes WHERE veg_type='veg' AND 'peanut'=ANY(allergens) LIMIT 1")
MEAT=$(sql "SELECT id FROM dishes WHERE veg_type='nonveg' AND NOT 'peanut'=ANY(allergens) LIMIT 1")
OK=$(pick "veg_type='veg' AND NOT 'peanut'=ANY(allergens)")
OTHER=$(sql "SELECT id FROM dishes WHERE restaurant_id<>'$RID' AND restaurant_id IN (SELECT id FROM restaurants WHERE city='Mumbai') AND veg_type='veg' AND NOT 'peanut'=ANY(allergens) LIMIT 1")
one="{\"dishId\":\"$OK\",\"quantity\":1}"
add(){ call POST /api/cart/items "{\"dishId\":\"$1\",\"quantity\":${2:-1}}"; }
pv(){ call POST /api/orders/preview "$1"; }
pl(){ call POST /api/orders/place "{\"confirmationId\":\"$1\"}"; }
call GET /api/restaurants/$RID/menu; show menu; echo "   dishes=$(get .dishes.length) leak=$(echo "$R" | grep -ci description)"
add $PEANUT; show "peanut dish"; add $MEAT; show "nonveg dish"; add $OK 0; show "quantity 0"
add $OK; show "valid dish"; add $OTHER; show "other restaurant"
pv; show preview; C=$(get .confirmationId)
pl nope; show "place bad id"; pl $C; show "place valid"; O=$(get .orderId); pl $C; show "reuse id"
call GET /api/orders/$O; show "order now"; echo "   status=$(get .status)"; sleep 16; call GET /api/orders/$O; echo "## after 16s -> $(get .status)"
call POST /api/orders/$O/cancel; show "cancel when ACCEPTED"
add $OK; pv; C=$(get .confirmationId); pl $C; O2=$(get .orderId); sql "UPDATE orders SET updated_at=now()-interval '31 seconds' WHERE id='$O2'" >/dev/null
call POST /api/orders/$O2/cancel; show "cancel after 31s"
add $OK; pv; C=$(get .confirmationId)
for i in 1 2; do curl -s -o /tmp/p$i -w '%{http_code}' -X POST $B/api/orders/place -H "Authorization: Bearer $T" -d "{\"confirmationId\":\"$C\"}" > /tmp/s$i & done; wait
echo "## double place -> $(cat /tmp/s1) and $(cat /tmp/s2)"
add $OK; pv; C=$(get .confirmationId); sql "UPDATE confirmations SET expires_at=now()-interval '1 second' WHERE id='$C'" >/dev/null; pl $C; show expired
pv; C=$(get .confirmationId); add $OK; pl $C; show "changed cart"
pv; C=$(get .confirmationId); sql "UPDATE dishes SET price=price+1 WHERE id='$OK'" >/dev/null; pl $C; show "changed price"; sql "UPDATE dishes SET price=price-1 WHERE id='$OK'" >/dev/null
add $OK 20; pv; show "above 2000" 260; V=$(get .overrideToken)
pl $V; show "override used as confirmation"
pv "{\"overrideToken\":\"$V\"}"; show "override without confirm"
pv "{\"overrideToken\":\"$V\",\"confirm\":true}"; show "override confirm"; C=$(get .confirmationId)
pv "{\"overrideToken\":\"$V\",\"confirm\":true}"; show "override reused"
pl $C; show "place above 2000"
add $OK 20; pv; V=$(get .overrideToken); add $OK; pv "{\"overrideToken\":\"$V\",\"confirm\":true}"; show "override after cart change"
call DELETE /api/cart/items/$OK; show "delete item"; add $OK; call DELETE /api/cart; show "clear cart"; pv; show "empty cart preview"
add $OK; sql "UPDATE restaurants SET is_open=false WHERE id='$RID'" >/dev/null; pv; show "closed preview"; sql "UPDATE restaurants SET is_open=true WHERE id='$RID'" >/dev/null
call DELETE /api/cart
curl -s -o /tmp/a -w '%{http_code}' -X POST $B/api/cart/items -H "Authorization: Bearer $T" -d "$one" > /tmp/s1 &
curl -s -o /tmp/b -w '%{http_code}' -X POST $B/api/cart/items -H "Authorization: Bearer $T" -d "{\"dishId\":\"$OTHER\",\"quantity\":1}" > /tmp/s2 & wait
echo "## two restaurants at once -> $(cat /tmp/s1) and $(cat /tmp/s2)"
T1=$T; T=$(tok | node -pe 'JSON.parse(require("fs").readFileSync(0)).token'); call GET /api/orders/$O; show "other user's order"
T=bogus; call GET /api/cart; show "bad token"; call GET /api/restaurants; show "search, bad token" 80
echo "## no token: search $(curl -s -o /dev/null -w '%{http_code}' $B/api/restaurants), cart $(curl -s -o /dev/null -w '%{http_code}' $B/api/cart), menu $(curl -s -o /dev/null -w '%{http_code}' $B/api/restaurants/$RID/menu), health $(curl -s $B/health)"
