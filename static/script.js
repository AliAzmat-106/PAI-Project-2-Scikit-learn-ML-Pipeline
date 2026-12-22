"use strict";
document.documentElement.classList.add("js");
const $ = id => document.getElementById(id);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const form = $("predictionForm");
const steps = [...document.querySelectorAll(".step")];
const labels = [...document.querySelectorAll(".step-label")];
const internetExtras = ["OnlineSecurity", "OnlineBackup", "DeviceProtection", "TechSupport", "StreamingTV", "StreamingMovies"];
const numeric = ["SeniorCitizen", "tenure", "MonthlyCharges", "TotalCharges"];
let current = 0, busy = false, gaugeFrame = 0, displayed = 0;

function showStep(index, focus = false) {
    current = index;
    steps.forEach((step, i) => { step.hidden = i !== index; });
    labels.forEach((label, i) => {
        label.classList.toggle("active", i === index);
        label.classList.toggle("complete", i < index);
        if (i === index) label.setAttribute("aria-current", "step");
        else label.removeAttribute("aria-current");
    });
    $("stepProgress").style.width = ((index + 1) / steps.length * 100) + "%";
    $("backBtn").hidden = index === 0;
    $("nextBtn").hidden = index === steps.length - 1;
    $("predictBtn").hidden = index !== steps.length - 1;
    if (focus) steps[index].querySelector("input,select")?.focus({preventScroll:true});
}
function validateStep(index) {
    const invalid = [...steps[index].querySelectorAll("input,select")].find(el => !el.checkValidity());
    if (!invalid) return true;
    showStep(index);
    invalid.reportValidity();
    return false;
}
function syncServices() {
    const phone = $("PhoneService").value;
    const lines = $("MultipleLines");
    lines.disabled = phone === "No";
    [...lines.options].forEach(o => o.disabled = phone === "No" ? o.value !== "No phone service" : o.value === "No phone service");
    if (phone === "No") lines.value = "No phone service";
    else if (lines.value === "No phone service") lines.value = "No";
    const online = $("InternetService").value !== "No";
    internetExtras.forEach(id => {
        const el = $(id);
        el.disabled = !online;
        [...el.options].forEach(o => o.disabled = online ? o.value === "No internet service" : o.value !== "No internet service");
        if (!online) el.value = "No internet service";
        else if (el.value === "No internet service") el.value = "No";
    });
}
function resetResult() {
    cancelAnimationFrame(gaugeFrame);
    displayed = 0;
    $("probability").textContent = "—";
    $("gauge").style.setProperty("--progress", "0%");
    $("gauge").style.setProperty("--gauge-color", "#46f5a5");
    $("riskBar").style.width = "0%";
    $("resultStatus").className = "status";
    $("resultStatus").textContent = "Awaiting input";
    $("resultDescription").textContent = "Complete the customer profile to generate a prediction.";
    $("errorMessage").hidden = true;
    $("loading").hidden = true;
}
function animateGauge(score, color) {
    cancelAnimationFrame(gaugeFrame);
    const start = displayed, startTime = performance.now();
    $("gauge").style.setProperty("--gauge-color", color);
    $("riskBar").style.background = color;
    $("riskBar").style.width = score + "%";
    function frame(now) {
        const t = reduced ? 1 : Math.min(1, (now - startTime) / 850);
        displayed = start + (score - start) * (1 - Math.pow(1-t, 3));
        $("gauge").style.setProperty("--progress", displayed + "%");
        $("probability").textContent = displayed.toFixed(2) + "%";
        if (t < 1) gaugeFrame = requestAnimationFrame(frame);
    }
    gaugeFrame = requestAnimationFrame(frame);
}
const high = {
    gender:"Female", SeniorCitizen:0, Partner:"No", Dependents:"No", tenure:5,
    PhoneService:"Yes", MultipleLines:"No", InternetService:"Fiber optic",
    OnlineSecurity:"No", OnlineBackup:"No", DeviceProtection:"No", TechSupport:"No",
    StreamingTV:"Yes", StreamingMovies:"Yes", Contract:"Month-to-month",
    PaperlessBilling:"Yes", PaymentMethod:"Electronic check", MonthlyCharges:95.50, TotalCharges:477.50
};
const low = {
    gender:"Male", SeniorCitizen:0, Partner:"Yes", Dependents:"Yes", tenure:68,
    PhoneService:"Yes", MultipleLines:"Yes", InternetService:"DSL",
    OnlineSecurity:"Yes", OnlineBackup:"Yes", DeviceProtection:"Yes", TechSupport:"Yes",
    StreamingTV:"Yes", StreamingMovies:"Yes", Contract:"Two year",
    PaperlessBilling:"No", PaymentMethod:"Bank transfer (automatic)", MonthlyCharges:85, TotalCharges:5780
};
function loadExample(data) {
    if (busy) return;
    Object.entries(data).forEach(([id,value]) => { $(id).value = value; });
    syncServices(); resetResult(); showStep(2, true);
}
$("highRiskBtn").addEventListener("click", () => loadExample(high));
$("lowRiskBtn").addEventListener("click", () => loadExample(low));
$("PhoneService").addEventListener("change", syncServices);
$("InternetService").addEventListener("change", syncServices);
$("nextBtn").addEventListener("click", () => { if (validateStep(current)) showStep(current+1,true); });
$("backBtn").addEventListener("click", () => showStep(current-1,true));
form.addEventListener("reset", () => requestAnimationFrame(() => { syncServices(); resetResult(); showStep(0); }));
form.addEventListener("input", () => { if (!busy && $("resultStatus").textContent !== "Awaiting input") resetResult(); });
function setBusy(state) {
    busy = state;
    form.querySelectorAll("button").forEach(el => el.disabled = state);
    form.querySelectorAll("input,select").forEach(el => el.disabled = state);
    $("highRiskBtn").disabled = $("lowRiskBtn").disabled = state;
    if (!state) syncServices();
    $("resultPanel").classList.toggle("busy", state);
    $("loading").hidden = !state;
    $("predictBtn").textContent = state ? "Analyzing…" : "Analyze churn ↗";
}
form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;
    if (current < steps.length-1) { if (validateStep(current)) showStep(current+1,true); return; }
    for (let i=0; i<steps.length; i++) if (!validateStep(i)) return;
    // Read disabled dependent fields too: the model needs all 19 features.
    const customer = {};
    form.querySelectorAll("input[name],select[name]").forEach(el => {
        customer[el.name] = numeric.includes(el.name) ? Number(el.value) : el.value;
    });
    resetResult();
    setBusy(true);
    $("resultStatus").textContent = "Analyzing";
    $("resultDescription").textContent = "Running the saved machine learning pipeline.";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
        const response = await fetch("/predict", {
            method:"POST", headers:{"Content-Type":"application/json"},
            body:JSON.stringify(customer), signal:controller.signal
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Prediction request failed.");
        const score = Number(data.probability);
        if (!Number.isFinite(score) || score < 0 || score > 100 || ![0,1].includes(data.prediction)) throw new Error("Unexpected prediction response.");
        const highRisk = data.prediction === 1;
        $("resultStatus").textContent = highRisk ? "Higher churn risk" : "Lower churn risk";
        $("resultStatus").className = "status " + (highRisk ? "high" : "low");
        $("resultDescription").textContent = data.result || (highRisk ? "Customer will likely churn" : "Customer will likely stay");
        animateGauge(score, highRisk ? "#ff8c88" : "#46f5a5");
    } catch (error) {
        $("resultStatus").textContent = "Prediction failed";
        $("resultDescription").textContent = "Unable to analyze this profile.";
        $("errorMessage").textContent = error.name === "AbortError" ? "Request timed out. Please try again." : error.message;
        $("errorMessage").hidden = false;
    } finally {
        clearTimeout(timeout);
        setBusy(false);
        if (window.innerWidth <= 900) $("resultPanel").scrollIntoView({behavior:reduced?"auto":"smooth",block:"center"});
    }
});
syncServices(); showStep(0);

// Scroll reveals and animated metric counters.
const revealElements = document.querySelectorAll(".reveal");
function countUp(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const decimals = suffix === "%" ? 2 : 0;
    const start = performance.now();
    function tick(now) {
        const t = reduced ? 1 : Math.min(1,(now-start)/1000);
        el.textContent = (target * (1-Math.pow(1-t,3))).toLocaleString("en-US",{minimumFractionDigits:decimals,maximumFractionDigits:decimals}) + suffix;
        if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}
if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        if (entry.target.matches("[data-count]")) countUp(entry.target);
        observer.unobserve(entry.target);
    }), {threshold:.08});
    revealElements.forEach(el => observer.observe(el));
    document.querySelectorAll("[data-count]").forEach(el => observer.observe(el));
} else revealElements.forEach(el => el.classList.add("visible"));
if (!reduced && matchMedia("(pointer:fine)").matches) {
    window.addEventListener("pointermove", e => {
        document.documentElement.style.setProperty("--mx", e.clientX+"px");
        document.documentElement.style.setProperty("--my", e.clientY+"px");
    }, {passive:true});
    document.querySelectorAll(".tilt").forEach(card => {
        card.addEventListener("pointermove", e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty("--ry", ((e.clientX-r.left)/r.width-.5)*9+"deg");
            card.style.setProperty("--rx", -((e.clientY-r.top)/r.height-.5)*9+"deg");
        });
        card.addEventListener("pointerleave", () => {card.style.setProperty("--rx","0deg");card.style.setProperty("--ry","0deg");});
    });
}
// Rotating 3D particle network, rendered on canvas with no dependencies.
const canvas = $("sphere");
const ctx = canvas.getContext("2d");
if (ctx) {
    const count = 260, points = [], links = [];
    const golden = Math.PI*(3-Math.sqrt(5));
    for (let i=0; i<count; i++) {
        const y=1-2*i/(count-1), r=Math.sqrt(1-y*y), theta=i*golden;
        points.push({x:r*Math.cos(theta),y,z:r*Math.sin(theta)});
    }
    for(let i=0;i<count;i++) for(let j=i+1;j<count;j++) {
        const a=points[i],b=points[j];
        if ((a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2 < .058) links.push([i,j]);
    }
    let w=0,h=0, onscreen=true;
    function resize() {
        const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
        w=r.width;h=r.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
        ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    function draw(time) {
        if (!w || !h) return;
        const a=time*.00022, sin=Math.sin(a), cos=Math.cos(a), rad=Math.min(w,h)*.34;
        ctx.clearRect(0,0,w,h);
        const projected=points.map(p=>{
            const x=p.x*cos-p.z*sin,z=p.x*sin+p.z*cos;
            const y=p.y*.93-z*.36, depth=p.y*.36+z*.93, k=3.7/(3.7-depth);
            return {x:w/2+x*rad*k,y:h/2+y*rad*k,z:depth,k};
        });
        links.forEach(([i,j])=>{
            const p=projected[i],q=projected[j],alpha=.07+(.5+(p.z+q.z)/4)*.35;
            ctx.strokeStyle="rgba(75,255,160,"+alpha+")";ctx.lineWidth=.65;
            ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
        });
        projected.sort((a,b)=>a.z-b.z).forEach(p=>{
            const alpha=.24+(p.z+1)*.34;
            ctx.fillStyle="rgba(117,255,178,"+alpha+")";
            ctx.beginPath();ctx.arc(p.x,p.y,1.65*p.k,0,Math.PI*2);ctx.fill();
            if(p.z>.58){ctx.fillStyle="rgba(70,245,165,.11)";ctx.beginPath();ctx.arc(p.x,p.y,5*p.k,0,Math.PI*2);ctx.fill();}
        });
    }
    resize();
    window.addEventListener("resize",()=>{resize();if(reduced)draw(0);});
    if("IntersectionObserver" in window)new IntersectionObserver(e=>onscreen=e[0].isIntersecting).observe(canvas);
    if(reduced)draw(0);else {
        function loop(t){if(onscreen && !document.hidden)draw(t);requestAnimationFrame(loop);}
        requestAnimationFrame(loop);
    }
}
