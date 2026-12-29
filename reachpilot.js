/* ReachPilot free-sample cleaner — runs 100% locally in the browser (or Node for tests).
   No network, no upload: the CSV never leaves the device. ZE/ZA add-on. */
(function (root) {
  "use strict";
  var COUNTRIES = {"20":["EG",[10]],"971":["AE",[9]],"966":["SA",[9]],"965":["KW",[8]],"974":["QA",[8]],"973":["BH",[8]],"968":["OM",[8]],"962":["JO",[9]],"961":["LB",[7,8]],"212":["MA",[9]],"213":["DZ",[9]],"216":["TN",[8]],"964":["IQ",[10]],"970":["PS",[9]],"249":["SD",[9]],"218":["LY",[9]],"967":["YE",[9]],"963":["SY",[9]]};
  var ISO = {}; Object.keys(COUNTRIES).forEach(function(d){ISO[COUNTRIES[d][0]]=d;});
  var ALIASES = {name:["name","full name","contact","الاسم","اسم","اسم العميل","العميل"],
    phone:["phone","mobile","tel","whatsapp","phone number","التليفون","الهاتف","الموبايل","رقم الهاتف","رقم الموبايل","واتساب"],
    email:["email","e-mail","mail","البريد","الإيميل","الايميل","بريد إلكتروني"],
    company:["company","business","clinic","الشركة","شركة","العيادة","المنشأة"],
    city:["city","location","المدينة","مدينة","المحافظة"], source:["source","المصدر","مصدر"]};

  function arabicDigits(s){return String(s||"").replace(/[٠-٩]/g,function(c){return "٠١٢٣٤٥٦٧٨٩".indexOf(c);}).replace(/[۰-۹]/g,function(c){return "۰۱۲۳۴۵۶۷۸۹".indexOf(c);});}
  function normHeader(h){return String(h||"").trim().toLowerCase().replace(/_/g," ").replace(/\s+/g," ");}
  function normText(s){return arabicDigits(s).toLowerCase().normalize("NFKD").replace(/[ً-ٰٟ]/g,"")
    .replace(/[إأآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي")
    .replace(/[^\p{L}\p{N} ]/gu," ").replace(/\s+/g," ").trim();}

  function cleanPhone(raw, defIso){
    defIso=(defIso||"EG").toUpperCase();
    if(!raw||!String(raw).trim()) return {value:"",valid:false};
    var s=arabicDigits(raw).trim().replace(/(?:ext|تحويلة|x)\.?\s*\d+$/i,"");
    var intl=s[0]==="+"||s.indexOf("00")===0, digits=s.replace(/\D/g,"");
    if(s.indexOf("00")===0) digits=digits.slice(2);
    if(!digits) return {value:"",valid:false};
    if(intl){
      var dials=Object.keys(COUNTRIES).sort(function(a,b){return b.length-a.length;});
      for(var i=0;i<dials.length;i++){var d=dials[i];
        if(digits.indexOf(d)===0){var nsn=digits.slice(d.length); if(nsn[0]==="0")nsn=nsn.slice(1);
          return {value:"+"+d+nsn,valid:COUNTRIES[d][1].indexOf(nsn.length)>=0};}}
      return {value:"+"+digits,valid:digits.length>=7&&digits.length<=15};
    }
    if(/^01\d{9}$/.test(digits)) return {value:"+20"+digits.slice(1),valid:true};
    if(/^05\d{8}$/.test(digits)&&defIso!=="AE"&&defIso!=="SA") return {value:"+971"+digits.slice(1),valid:true};
    var dial=ISO[defIso]||"20";
    if(digits.indexOf(dial)===0&&COUNTRIES[dial][1].indexOf(digits.length-dial.length)>=0)
      return {value:"+"+digits,valid:true};
    var n=digits[0]==="0"?digits.slice(1):digits;
    return {value:"+"+dial+n,valid:COUNTRIES[dial][1].indexOf(n.length)>=0};
  }
  function cleanEmail(raw){var e=String(raw||"").trim().toLowerCase();
    return {value:e,valid:/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)};}
  function emailKey(e){var p=e.split("@"); if(p.length!==2)return e;
    var local=p[0].split("+")[0]; if(p[1]==="gmail.com"||p[1]==="googlemail.com")local=local.replace(/\./g,"");
    return local+"@"+p[1];}

  function parseCSV(text){
    text=String(text||"").replace(/^\uFEFF/,"");
    var rows=[],row=[],cell="",q=false;
    for(var i=0;i<text.length;i++){var c=text[i];
      if(q){ if(c==='"'){ if(text[i+1]==='"'){cell+='"';i++;} else q=false; } else cell+=c; }
      else if(c==='"') q=true;
      else if(c===","){row.push(cell);cell="";}
      else if(c==="\n"||c==="\r"){ if(c==="\r"&&text[i+1]==="\n")i++; row.push(cell);cell="";
        if(row.some(function(x){return x.trim()!=="";}))rows.push(row); row=[]; }
      else cell+=c; }
    row.push(cell); if(row.some(function(x){return x.trim()!=="";}))rows.push(row);
    if(!rows.length) return {headers:[],records:[]};
    var headers=rows[0].map(function(h){return h.trim();});
    var records=rows.slice(1).map(function(r){var o={};headers.forEach(function(h,j){o[h]=(r[j]||"").trim();});return o;});
    return {headers:headers,records:records};
  }
  function toCSV(headers,records){
    function esc(v){v=String(v==null?"":v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
    return [headers.join(",")].concat(records.map(function(r){return headers.map(function(h){return esc(r[h]);}).join(",");})).join("\n")+"\n";
  }

  function cleanLeads(text, opts){
    opts=opts||{}; var defIso=opts.defaultCountry||"EG", limit=opts.limit||50;
    var parsed=parseCSV(text), headers=parsed.headers, all=parsed.records;
    var truncated=all.length>limit, records=all.slice(0,limit);
    var lookup={}; Object.keys(ALIASES).forEach(function(k){ALIASES[k].forEach(function(a){lookup[normHeader(a)]=k;});});
    var col={},used={};
    headers.forEach(function(h){var k=lookup[normHeader(h)]; if(k&&!used[k]){col[k]=h;used[k]=1;}});
    var rows=records.map(function(r,i){
      var p=cleanPhone(col.phone?r[col.phone]:"",defIso), e=cleanEmail(col.email?r[col.email]:"");
      var flags=[];
      if(!(col.name&&r[col.name]))flags.push("missing_name");
      if(!(col.phone&&r[col.phone]))flags.push("missing_phone"); else if(!p.valid)flags.push("invalid_phone");
      if(!(col.email&&r[col.email]))flags.push("missing_email"); else if(!e.valid)flags.push("invalid_email");
      if(!(col.company&&r[col.company]))flags.push("missing_company");
      return {id:i+1,raw:r,name:col.name?r[col.name]:"",phone:p.value,phoneValid:p.valid,
        email:e.value,emailValid:e.valid,company:col.company?r[col.company]:"",city:col.city?r[col.city]:"",flags:flags};
    });
    // union-find dedupe: exact phone / email, then same normalised name+company
    var parent=rows.map(function(_,i){return i;});
    function find(x){while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;}
    var reasons={};
    function union(a,b,why){var ra=find(a),rb=find(b); if(ra!==rb){parent[rb]=ra; reasons[b]=why;}}
    var seen={};
    rows.forEach(function(r,i){
      [["phone",r.phoneValid?r.phone:""],["email",r.emailValid?emailKey(r.email):""],
       ["nameco",(normText(r.name)&&normText(r.company))?normText(r.name)+"|"+normText(r.company):""]]
      .forEach(function(kv){ if(!kv[1])return; var key=kv[0]+":"+kv[1];
        if(key in seen) union(seen[key],i,"same "+kv[0]+" "+kv[1]); else seen[key]=i; });
    });
    var groups={}; rows.forEach(function(r,i){var g=find(i);(groups[g]=groups[g]||[]).push(i);});
    function completeness(r){return [r.name,r.phone,r.email,r.company,r.city].filter(Boolean).length;}
    var clean=[],dups=[];
    Object.keys(groups).forEach(function(g){
      var idx=groups[g].slice().sort(function(a,b){return completeness(rows[b])-completeness(rows[a])||a-b;});
      var keep=rows[idx[0]], merged=Object.assign({},keep.raw);
      idx.slice(1).forEach(function(i){Object.keys(merged).forEach(function(h){if(!merged[h]&&rows[i].raw[h])merged[h]=rows[i].raw[h];});});
      if(col.phone&&keep.phone)merged[col.phone]=keep.phone;
      if(col.email&&keep.email)merged[col.email]=keep.email;
      merged.quality_flags=keep.flags.join(";"); merged.duplicates_merged=String(idx.length-1);
      clean.push(merged);
      idx.slice(1).forEach(function(i){var d=Object.assign({},rows[i].raw);
        d.removed_reason=reasons[i]||"duplicate of kept row"; d.kept_row_id=String(keep.id); dups.push(d);});
    });
    var summary={input_rows:records.length,total_rows_in_file:all.length,truncated_to_free_sample:truncated,
      clean_rows:clean.length,duplicates_removed:dups.length,
      duplicate_pct:records.length?Math.round(dups.length/records.length*1000)/10:0,
      invalid_phone:rows.filter(function(r){return r.flags.indexOf("invalid_phone")>=0;}).length,
      invalid_email:rows.filter(function(r){return r.flags.indexOf("invalid_email")>=0;}).length,
      missing_name:rows.filter(function(r){return r.flags.indexOf("missing_name")>=0;}).length,
      reachable:rows.filter(function(r){return r.phoneValid||r.emailValid;}).length,default_country:defIso};
    return {headers:headers,clean:clean,duplicates:dups,summary:summary,
      cleanCSV:toCSV(headers.concat(["quality_flags","duplicates_merged"]),clean),
      duplicatesCSV:toCSV(headers.concat(["removed_reason","kept_row_id"]),dups)};
  }
  var api={cleanLeads:cleanLeads,cleanPhone:cleanPhone,cleanEmail:cleanEmail,parseCSV:parseCSV,toCSV:toCSV,normText:normText};
  if(typeof module!=="undefined"&&module.exports)module.exports=api; root.ReachPilot=api;
})(typeof window!=="undefined"?window:globalThis);
