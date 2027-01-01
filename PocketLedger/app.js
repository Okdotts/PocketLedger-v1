(() => {
  const KEY = "pocketledger.v1";
  const $ = id => document.getElementById(id);
  const todayISO = () => new Date().toISOString().slice(0,10);
  const dateObj = s => new Date(`${s}T12:00:00`);
  const money = n => new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(Number(n)||0);
  const monthKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
  const monthName = d => d.toLocaleDateString("en-NG",{month:"long",year:"numeric"});
  const categories = ["Food","Transport","Groceries","Utilities","Communication","Personal care","Health","Entertainment","Education","Household","Giving","Other"];
  const icons = {Food:"🍲",Transport:"🚌",Groceries:"🛒",Utilities:"💡",Communication:"📱","Personal care":"🧴",Health:"✚",Entertainment:"🎟",Education:"📚",Household:"🏠",Giving:"♡",Other:"•"};
  const defaultState = () => ({expenses:[],incomes:[],budgets:{},target:30,tradeoffs:{},reviewDismissed:{},remindersEnabled:false,sampleLoaded:false});
  let state = load();
  let viewing = new Date(); viewing.setDate(1);
  let pendingExpense = null;
  function load(){try{return {...defaultState(),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return defaultState()}}
  function save(){localStorage.setItem(KEY,JSON.stringify(state));render()}
  function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
  function inMonth(date,key){return String(date||"").slice(0,7)===key}
  function expensesFor(key){return state.expenses.filter(x=>inMonth(x.date,key))}
  function incomesFor(key){return state.incomes.filter(x=>inMonth(x.date,key))}
  function sum(items){return items.reduce((a,x)=>a+Number(x.amount||0),0)}
  function budgetFor(key){return Number(state.budgets[key]||0)}
  function spentFor(key){return sum(expensesFor(key))}
  function setDateDefaults(){$("expenseDate").value=todayISO();$("incomeDate").value=todayISO()}
  function render(){
    const key=monthKey(viewing), ex=expensesFor(key), inc=incomesFor(key), spent=sum(ex), income=sum(inc), budget=budgetFor(key), remaining=budget-spent, savings=income-spent, pct=budget>0?spent/budget*100:0;
    $("monthLabel").textContent=monthName(viewing);$("monthSpent").textContent=money(spent);$("expenseCount").textContent=`${ex.length} recorded expense${ex.length===1?"":"s"}`;$("monthIncome").textContent=money(income);$("monthSavings").textContent=money(savings);
    $("budgetRemaining").textContent=budget?money(remaining):"—";$("budgetStatus").textContent=budget?(remaining>=0?"Available to spend":"Over monthly budget"):"Set a monthly budget to begin";
    $("budgetUsedText").textContent=budget?`${money(spent)} of ${money(budget)} used`:"No budget set";$("budgetPercent").textContent=budget?`${Math.round(pct)}%`:"—";
    $("budgetBar").style.width=`${Math.min(100,pct)}%`;$("budgetBar").className="progress-fill"+(pct>=100?" over":pct>=86?" warn":"");
    $("allocationHint").textContent=budget?`Guidance only — you can always record a real expense, even when the plan is exceeded.`:"Set a monthly budget to see your daily and weekly allowance.";
    const now=new Date(), dayOfMonth=now.getDate(), daysInMonth=new Date(viewing.getFullYear(),viewing.getMonth()+1,0).getDate();
    const weekStart=Math.floor((Math.max(1,dayOfMonth)-1)/7)*7+1, weekEnd=Math.min(weekStart+6,daysInMonth), weekDays=weekEnd-weekStart+1;
    const weekSpent=ex.filter(x=>{let d=dateObj(x.date).getDate();return d>=weekStart&&d<=weekEnd}).reduce((a,x)=>a+Number(x.amount),0);
    const weekBudget=budget?budget*weekDays/daysInMonth:0;
    $("weekAllowance").textContent=budget?money(weekBudget-weekSpent):"—";$("dayAllowance").textContent=budget?money(Math.max(0,(budget-spent)/Math.max(1,daysInMonth-dayOfMonth+1))):"—";
    $("targetText").textContent=`${state.target}% of income`;$("targetAmount").textContent=money(income*state.target/100);
    renderExpenses(ex);renderCategories(ex,spent);renderOverview();
    $("listCount").textContent=`${ex.length} entr${ex.length===1?"y":"ies"}`;
  }
  function renderExpenses(items){
    const search=$("searchExpenses").value.toLowerCase(), cat=$("filterCategory").value;
    const list=items.filter(x=>(!search||x.description.toLowerCase().includes(search)||x.category.toLowerCase().includes(search))&&(!cat||x.category===cat)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);
    $("expenseList").innerHTML=list.length?list.map(x=>`<div class="expense-item"><div class="expense-left"><div class="category-icon">${icons[x.category]||"•"}</div><div style="min-width:0"><div class="expense-name">${escapeHTML(x.description)}${x.sample?'<span class="sample-tag">SAMPLE</span>':''}</div><div class="expense-meta">${x.category} · ${dateObj(x.date).toLocaleDateString("en-NG",{day:"numeric",month:"short"})}${x.note?` · ${escapeHTML(x.note)}`:""}</div></div></div><div class="expense-right"><div class="expense-amount">${money(x.amount)}</div><button class="delete-entry" data-delete-expense="${x.id}">Delete</button></div></div>`).join(""):`<div class="empty-state">No matching expenses for this month.</div>`;
  }
  function renderCategories(items,total){
    const grouped={};items.forEach(x=>grouped[x.category]=(grouped[x.category]||0)+Number(x.amount));
    const rows=Object.entries(grouped).sort((a,b)=>b[1]-a[1]);
    $("categoryBreakdown").innerHTML=rows.length?rows.map(([c,v])=>`<div class="category-row"><div class="category-label"><span>${icons[c]||"•"} ${c}</span><strong>${money(v)}</strong></div><div class="mini-track"><div class="mini-fill" style="width:${total?Math.max(2,v/total*100):0}%"></div></div></div>`).join(""):'<p class="empty-state">Your category breakdown will appear here.</p>';
  }
  function renderOverview(){
    const now=new Date(), months=[];
    for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1),k=monthKey(d);months.push({d,k,spent:spentFor(k)})}
    const max=Math.max(1,...months.map(x=>x.spent));
    $("monthlyOverview").innerHTML=months.map(x=>`<div class="month-bar"><div class="bar-space"><div class="bar-fill" style="height:${Math.max(2,x.spent/max*100)}%"></div></div><strong>${money(x.spent)}</strong><span>${x.d.toLocaleDateString("en-NG",{month:"short"})}</span></div>`).join("");
  }
  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  function maybeBudgetWarning(item){
    const key=monthKey(dateObj(item.date)),budget=budgetFor(key),spent=spentFor(key);
    if(!budget)return addExpense(item);
    const proposed=spent+Number(item.amount),pct=proposed/budget*100;
    if(pct>=86){pendingExpense=item;$("tradeoffMessage").textContent=`This expense would bring your monthly spending to ${Math.round(pct)}% of your ${money(budget)} budget. ${proposed>budget?`It would exceed the budget by ${money(proposed-budget)}.`:"You are entering the caution zone."}`;
      const gap=Math.max(0,proposed-budget);
      $("tradeoffSuggestions").innerHTML=gap?`<div class="tradeoff-option"><strong>Possible adjustment</strong><p class="small">If you want to offset ${money(gap)}, choose a future planned expense to reduce. This is not a real deduction.</p><label><input type="checkbox" id="tradeoffCheck"> Mark ${money(gap)} as an amount to save from future discretionary spending</label></div>`:"";
      $("tradeoffDialog").showModal();
    }else addExpense(item);
  }
  function addExpense(item){
    state.expenses.push(item);
    const key=monthKey(dateObj(item.date));state.reviewDismissed[key+"-"+item.date]=false;
    save();$("expenseForm").reset();setDateDefaults();$("expenseFeedback").textContent="Expense recorded.";toast("Expense recorded successfully.");
  }
  $("expenseForm").addEventListener("submit",e=>{e.preventDefault();const item={id:crypto.randomUUID(),description:$("expenseText").value.trim(),amount:Number($("expenseAmount").value),category:$("expenseCategory").value,date:$("expenseDate").value,note:$("expenseNote").value.trim(),createdAt:Date.now()};if(!item.description||!item.amount||item.amount<=0||!item.date)return;maybeBudgetWarning(item)});
  $("tradeoffForm").addEventListener("submit",e=>{e.preventDefault();if(!pendingExpense)return;const checkbox=$("tradeoffCheck");if(checkbox?.checked){const key=monthKey(dateObj(pendingExpense.date));state.tradeoffs[key]=(state.tradeoffs[key]||0)+Math.max(0,spentFor(key)+pendingExpense.amount-budgetFor(key))}const item=pendingExpense;pendingExpense=null;$("tradeoffDialog").close();addExpense(item)});
  $("incomeForm").addEventListener("submit",e=>{e.preventDefault();const item={id:crypto.randomUUID(),source:$("incomeSource").value.trim(),amount:Number($("incomeAmount").value),date:$("incomeDate").value,createdAt:Date.now()};if(!item.source||!item.amount||item.amount<=0)return;state.incomes.push(item);save();$("incomeForm").reset();$("incomeDate").value=todayISO();toast("Income recorded.")});
  $("expenseList").addEventListener("click",e=>{const id=e.target.dataset.deleteExpense;if(!id)return;if(confirm("Delete this expense record?")){state.expenses=state.expenses.filter(x=>x.id!==id);save();toast("Expense deleted.")}});
  $("searchExpenses").addEventListener("input",()=>renderExpenses(expensesFor(monthKey(viewing))));$("filterCategory").addEventListener("change",()=>renderExpenses(expensesFor(monthKey(viewing))));
  $("filterCategory").innerHTML='<option value="">All categories</option>'+categories.map(x=>`<option>${x}</option>`).join("");
  $("prevMonth").onclick=()=>{viewing=new Date(viewing.getFullYear(),viewing.getMonth()-1,1);render()};
  $("nextMonth").onclick=()=>{viewing=new Date(viewing.getFullYear(),viewing.getMonth()+1,1);render()};
  $("editBudgetBtn").onclick=()=>{$("budgetAmount").value=budgetFor(monthKey(viewing))||"";$("budgetDialog").showModal()};
  $("budgetForm").addEventListener("submit",e=>{e.preventDefault();state.budgets[monthKey(viewing)]=Number($("budgetAmount").value)||0;$("budgetDialog").close();save();toast("Monthly budget saved.")});
  $("targetBtn").onclick=()=>{$("targetPercent").value=state.target;$("targetPercentLabel").textContent=state.target+"%";$("targetDialog").showModal()};
  $("targetPercent").oninput=()=>{$("targetPercentLabel").textContent=$("targetPercent").value+"%"};
  $("targetForm").addEventListener("submit",e=>{e.preventDefault();state.target=Number($("targetPercent").value);$("targetDialog").close();save();toast("Savings target updated.")});
  $("settingsBtn").onclick=()=>$("settingsDialog").showModal();
  document.querySelectorAll(".close-dialog").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
  $("exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify({app:"PocketLedger",version:1,exportedAt:new Date().toISOString(),data:state},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`pocketledger-backup-${todayISO()}.json`;a.click();URL.revokeObjectURL(a.href);toast("Backup exported.")};
  $("importFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const parsed=JSON.parse(await file.text()),d=parsed.data||parsed;if(!Array.isArray(d.expenses)||!Array.isArray(d.incomes))throw Error("Invalid backup");if(!confirm("Restore this backup? It will replace the current PocketLedger records."))return;state={...defaultState(),...d};save();$("settingsDialog").close();toast("Backup restored.")}catch(err){alert("Could not restore this file. Please choose a valid PocketLedger JSON backup.")}e.target.value=""});
  $("clearBtn").onclick=()=>{if(confirm("Permanently delete all PocketLedger records stored in this browser? Export a backup first if you may need these records.")){state=defaultState();save();$("settingsDialog").close();toast("All local records deleted.")}};
  $("sampleBtn").onclick=()=>{if(state.sampleLoaded&&!confirm("Sample data has already been loaded. Add another copy?"))return;const examples=[
    ["2026-11-02","Breakfast",1800,"Food"],["2026-11-02","Bus fare",900,"Transport"],["2026-11-04","Bottled water",500,"Food"],["2026-11-05","Lunch",3200,"Food"],["2026-11-06","Airtime",2000,"Communication"],["2026-11-09","Groceries",12500,"Groceries"],["2026-11-12","Ride fare",3500,"Transport"],["2026-11-15","Electricity",8000,"Utilities"],["2026-11-19","Soda",700,"Food"],["2026-11-23","Personal care",4500,"Personal care"],["2026-12-01","Breakfast",2200,"Food"],["2026-12-02","Transport",1200,"Transport"],["2026-12-04","Lunch",3800,"Food"],["2026-12-07","Groceries",16500,"Groceries"],["2026-12-10","Data subscription",5000,"Communication"],["2026-12-13","Soda",700,"Food"],["2026-12-17","Dinner",4500,"Food"],["2026-12-20","Household items",6800,"Household"],["2026-12-24","Transport",3000,"Transport"],["2026-12-28","Health supplies",2500,"Health"]];
    examples.forEach(([date,description,amount,category])=>state.expenses.push({id:crypto.randomUUID(),date,description,amount,category,note:"Demonstration record",createdAt:Date.now(),sample:true}));
    state.incomes.push({id:crypto.randomUUID(),date:"2026-11-01",source:"Sample salary",amount:250000,createdAt:Date.now(),sample:true},{id:crypto.randomUUID(),date:"2026-12-01",source:"Sample salary",amount:250000,createdAt:Date.now(),sample:true});
    state.budgets["2026-11"]=150000;state.budgets["2026-12"]=150000;state.sampleLoaded=true;save();viewing=new Date(2026,11,1);render();$("settingsDialog").close();toast("Sample data added for November and December 2026.")};
  $("reviewBtn").onclick=runReview;
  function runReview(){
    const today=todayISO(),key=monthKey(new Date()),items=state.expenses.filter(x=>x.date===today),total=sum(items),seen=new Set(items.map(x=>x.category));
    const historical=state.expenses.filter(x=>x.date<today&&!x.sample),freq={};historical.forEach(x=>freq[x.category]=(freq[x.category]||0)+1);
    const likely=Object.entries(freq).sort((a,b)=>b[1]-a[1]).filter(([c])=>!seen.has(c)).slice(0,3).map(([c])=>c);
    let html=`<div class="review-item"><strong>Today's recorded total: ${money(total)}</strong><p class="small">${items.length} expense${items.length===1?"":"s"} recorded for ${dateObj(today).toLocaleDateString("en-NG",{day:"numeric",month:"long"})}.</p></div>`;
    if(likely.length){html+=`<div class="review-item"><strong>Anything missing?</strong><p class="small">Based on your previous records, you may want to check whether you spent on: ${likely.join(", ")}. These are prompts, not confirmed expenses.</p><div class="review-actions">${likely.map(c=>`<button data-review-category="${c}">I spent on ${c}</button>`).join("")}<button data-review-dismiss>None missing</button></div></div>`}
    else html+='<div class="review-item">No obvious category prompts today. Think back over transport, meals, small purchases and transfers.</div>';
    $("reviewResults").innerHTML=html;
    $("reviewResults").onclick=e=>{const c=e.target.dataset.reviewCategory;if(c){$("expenseCategory").value=c;$("expenseText").focus();$("expenseFeedback").textContent=`If you did spend on ${c.toLowerCase()}, enter the amount above.`;window.scrollTo({top:0,behavior:"smooth"})}if(e.target.hasAttribute("data-review-dismiss")){state.reviewDismissed[key+"-"+today]=true;save();$("reviewResults").innerHTML='<div class="review-item">Review completed. No additional expenses added.</div>'}};
  }
  function setupReminder(){if(!("Notification"in window))return;const hour=new Date().getHours();if(hour>=19&&Notification.permission==="granted"){const today=todayISO(),already=state.expenses.some(x=>x.date===today);if(!already&&!sessionStorage.getItem("pl-evening-"+today)){new Notification("PocketLedger evening check-in",{body:"Take a moment to record any spending you may have missed."});sessionStorage.setItem("pl-evening-"+today,"1")}}}
  $("todayLabel").textContent=new Date().toLocaleDateString("en-NG",{weekday:"long",day:"numeric",month:"long"}).toUpperCase();
  const h=new Date().getHours();$("greeting").textContent=h<12?"morning":h<17?"afternoon":"evening";
  setDateDefaults();render();setupReminder();
  if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();