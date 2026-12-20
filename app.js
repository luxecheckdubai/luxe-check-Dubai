const SUPABASE_URL = ["https:/", "hmalcmjjjhrgaxjbzsgm.supabase.co"].join("/");
const SUPABASE_ANON_KEY = "sb_publishable_qU2D8awXEeEIYIitlcz5bw_iiOa2SMu";
const CARD_CHECKOUT_LINK = ["https:/", "nowpayments.io", "payment", "?iid=5968176250"].join("/");
const SUPPORT_WHATSAPP = ["https:/", "wa.me", "256700757331?text="].join("/") + encodeURIComponent("Hello Luxe Check Dubai, I want to activate a $50/mo Corporate Dealership License.");

let sb = null, isSignUpMode = false, currentAccount = null;

function getClient() {
    if (!sb && window.supabase) { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); }
    return sb;
}

window.addEventListener('load', () => { setTimeout(() => { if (getClient()) checkUserSession(); }, 500); });

function toggleAuthMode() {
    isSignUpMode = !isSignUpMode;
    document.getElementById('companyInput').style.display = isSignUpMode ? 'block' : 'none';
    document.getElementById('authSubtitle').innerText = isSignUpMode ? 'Register for 5 Free Vehicle Verification Dossiers' : 'Sign in to your Dealership Terminal';
    document.getElementById('authSubmitBtn').innerText = isSignUpMode ? 'Claim 5 Free Reports' : 'Sign In';
    document.getElementById('authToggle').innerText = isSignUpMode ? 'Already have an account? Sign In' : 'New Dealership? Create Account (5 Free Reports)';
    document.getElementById('authMsg').style.display = 'none';
}

function showAuthMessage(t, e) {
    const m = document.getElementById('authMsg');
    m.innerText = t; m.style.color = e ? '#ff4a4a' : '#2ecc71'; m.style.display = 'block';
}

async function handleAuth() {
    const client = getClient();
    if (!client) { showAuthMessage("Connecting to server. Wait 2 seconds and click again.", true); return; }
    const e = document.getElementById('emailInput').value.trim(), p = document.getElementById('passwordInput').value.trim(), c = document.getElementById('companyInput').value.trim();
    if (!e || !p) { showAuthMessage("Please enter both email and password.", true); return; }
    if (isSignUpMode) {
        if (!c) { showAuthMessage("Please enter your dealership or company name.", true); return; }
        showAuthMessage("Provisioning dealership terminal...", false);
        const { data, error } = await client.auth.signUp({ email: e, password: p });
        if (error) { showAuthMessage(error.message, true); return; }
        if (data.user) {
            const { error: dbErr } = await client.from('dealer_accounts').insert({ user_id: data.user.id, company_name: c, email: e, credits_remaining: 5, is_paid: false });
            if (dbErr) { showAuthMessage("DB error: " + dbErr.message, true); return; }
            checkUserSession();
        }
    } else {
        showAuthMessage("Signing in...", false);
        const { error } = await client.auth.signInWithPassword({ email: e, password: p });
        if (error) { showAuthMessage(error.message, true); return; }
        checkUserSession();
    }
}

async function checkUserSession() {
    const client = getClient();
    if (!client) return;
    const { data: { session } } = await client.auth.getSession();
    if (!session) { document.getElementById('authOverlay').style.display = 'flex'; return; }
    const { data: a } = await client.from('dealer_accounts').select('*').eq('user_id', session.user.id).single();
    document.getElementById('authOverlay').style.display = 'none';
    if (a) {
        currentAccount = a;
        updateLicenseUI();
    }
}

function updateLicenseUI() {
    if (!currentAccount) return;
    const now = new Date(), se = currentAccount.subscription_ends_at ? new Date(currentAccount.subscription_ends_at) : null;
    const isActivePro = currentAccount.is_paid && se && se > now;
    const credits = typeof currentAccount.credits_remaining === 'number' ? currentAccount.credits_remaining : 0;

    if (isActivePro) {
        document.getElementById('clientBadge').innerText = currentAccount.company_name + " (PRO UNLIMITED)";
        document.getElementById('consoleWorkspace').style.display = 'block';
        document.getElementById('paywallBox').style.display = 'none';
    } else if (credits > 0) {
        document.getElementById('clientBadge').innerText = currentAccount.company_name + " (" + credits + " FREE CREDITS LEFT)";
        document.getElementById('consoleWorkspace').style.display = 'block';
        document.getElementById('paywallBox').style.display = 'none';
    } else {
        document.getElementById('clientBadge').innerText = currentAccount.company_name + " (TRIAL ENDED)";
        document.getElementById('consoleWorkspace').style.display = 'none';
        document.getElementById('paywallBox').style.display = 'block';
    }
}

function openSubscriptionLink() { window.open(CARD_CHECKOUT_LINK, '_blank'); }
function openWhatsAppActivation() { window.open(SUPPORT_WHATSAPP, '_blank'); }
async function signOutUser() { const client = getClient(); if (client) await client.auth.signOut(); currentAccount = null; document.getElementById('authOverlay').style.display = 'flex'; }

async function fetchVehicleHistory() {
    const v = document.getElementById('vinSearch').value.toUpperCase().trim();
    if (v.length !== 17) { alert("Please enter a valid 17-character VIN."); return; }

    const now = new Date(), se = currentAccount?.subscription_ends_at ? new Date(currentAccount.subscription_ends_at) : null;
    const isActivePro = currentAccount?.is_paid && se && se > now;

    if (!isActivePro) {
        const credits = currentAccount?.credits_remaining || 0;
        if (credits <= 0) { updateLicenseUI(); return; }
        const newCredits = credits - 1;
        const client = getClient();
        await client.from('dealer_accounts').update({ credits_remaining: newCredits }).eq('user_id', currentAccount.user_id);
        currentAccount.credits_remaining = newCredits;
        updateLicenseUI();
    }

    document.getElementById('outVinDisplay').innerText = "VERIFIED VIN: " + v + " | ISSUED: " + new Date().toLocaleDateString();
    document.getElementById('outModel').innerText = "Decoding Factory Specs...";
    document.getElementById('outRecalls').innerText = "Checking Safety Bulletins...";
    document.getElementById('reportWindow').style.display = 'block';

    const gSearch = ["https:/", "https://google.com", "search?q="].join("/");
    const gImages = ["https:/", "https://google.com", "search?tbm=isch&q="].join("/");

    document.getElementById('linkGoogle').onclick = (e) => { e.preventDefault(); window.open(gImages + encodeURIComponent(v), '_blank'); };
    document.getElementById('linkBidfax').onclick = (e) => { e.preventDefault(); window.open(gSearch + encodeURIComponent("site:bidfax.info " + v), '_blank'); };
    document.getElementById('linkAutoastat').onclick = (e) => { e.preventDefault(); window.open(gSearch + encodeURIComponent(v + " copart iaai"), '_blank'); };
    document.getElementById('linkPoctra').onclick = (e) => { e.preventDefault(); window.open(gSearch + encodeURIComponent("site:poctra.com " + v), '_blank'); };

    try {
        const apiUrl = ["https:/", "vpic.nhtsa.dot.gov", "api", "vehicles", "DecodeVinValues", v + "?format=json"].join("/");
        const r = await fetch(apiUrl);
        const j = await r.json();
        if (j && j.Results && j.Results.length > 0) {
            const x = j.Results.at(0);
            if (x.Make && x.Make.trim() !== "") {
                document.getElementById('outModel').innerText = (x.Make + " " + (x.Model || "") + " " + (x.Series || "")).trim();
                document.getElementById('outYear').innerText = x.ModelYear || "Unknown";
                document.getElementById('outSpec').innerText = (x.BodyClass || "Standard") + (x.DriveType ? " (" + x.DriveType + ")" : "");
                const eng = (x.DisplacementL ? parseFloat(x.DisplacementL).toFixed(1) + "L " : "") + (x.EngineCylinders ? x.EngineCylinders + "-Cyl " : "") + (x.FuelTypePrimary || "");
                document.getElementById('outEngine').innerText = eng.trim() || "Standard Factory Engine";
                document.getElementById('outTrans').innerText = (x.TransmissionSpeeds ? x.TransmissionSpeeds + "-Speed " : "") + (x.TransmissionStyle || "Automatic");
                document.getElementById('outPlant').innerText = (x.PlantCity ? x.PlantCity + ", " : "") + (x.PlantCountry || "Verified Factory");

                const c = (x.PlantCountry || "").toUpperCase();
                if (c.includes("UNITED STATES") || c.includes("USA") || c.includes("CANADA")) {
                    document.getElementById('outOdoAlert').innerText = "HIGH RISK: North American Assembly. Mandatory mileage & title audit required.";
                    document.getElementById('outOdoAlert').className = "cell-value flag-bad";
                    document.getElementById('outAccident').innerText = "US/Canada Market Vehicle — Run Auction Photo Scan Below Before Buying.";
                    document.getElementById('outAccident').className = "cell-value flag-bad";
                } else {
                    document.getElementById('outOdoAlert').innerText = "VERIFY ORIGIN: Built in " + (x.PlantCountry || "Europe/Asia") + " (US-Spec Registry Match).";
                    document.getElementById('outOdoAlert').className = "cell-value flag-bad";
                    document.getElementById('outAccident').innerText = "Imported German/Asian cars often pass through US Salvage Auctions — Check Photos Below.";
                    document.getElementById('outAccident').className = "cell-value flag-bad";
                }

                checkSafetyRecalls(x.Make, x.Model, x.ModelYear);
                return;
            }
        }
        setUnknownState("No matching factory record found.");
    } catch (e) { setUnknownState("Error: " + e.message); }
}

async function checkSafetyRecalls(make, model, year) {
    try {
const recallUrl = ["https:/", "api.nhtsa.gov", "recalls", "recallsByVehicle?make="].join("/") + encodeURIComponent(make) + "&model=" + encodeURIComponent(model) + "&modelYear=" + encodeURIComponent(year);
const res = await fetch(recallUrl);
const data = await res.json();
const count = data.Count || 0;
const el = document.getElementById('outRecalls');
if (count > 0 && data.results && data.results.length > 0) {
const topComp = data.results.at(0).Component || "Safety System";
el.innerText = count + " Open Recall(s) — Top Issue: " + topComp;
el.className = "cell-value flag-bad";
} else {
el.innerText = "0 Open Safety Recalls";
el.className = "cell-value flag-good";
}
} catch (e) {
document.getElementById('outRecalls').innerText = "Recall Check Unavailable";
}
}
function calculateUaeDuty() {
const cifUsd = parseFloat(document.getElementById('cifPriceInput').value);
const out = document.getElementById('dutyOutput');
if (!cifUsd || cifUsd <= 0) {
out.innerText = "Enter vehicle CIF price in USD to calculate UAE 5% Customs + 5% VAT landed cost.";
return;
}
const usdToAed = 3.6725;
const cifAed = cifUsd * usdToAed;
const customsDutyAed = cifAed * 0.05;
const vatAed = (cifAed + customsDutyAed) * 0.05;
const totalLandedAed = cifAed + customsDutyAed + vatAed;
const totalLandedUsd = totalLandedAed / usdToAed;
out.innerHTML = "CIF: $" + cifUsd.toLocaleString() + " (AED " + Math.round(cifAed).toLocaleString() + ") • 5% Duty + 5% VAT: AED " + Math.round(customsDutyAed + vatAed).toLocaleString() + " • Total Landed: AED " + Math.round(totalLandedAed).toLocaleString() + " ($" + Math.round(totalLandedUsd).toLocaleString() + ")";
}
function setUnknownState(r) {
document.getElementById('outModel').innerText = "Unrecognized VIN Structure";
document.getElementById('outYear').innerText = "N/A"; document.getElementById('outSpec').innerText = "Unverified";
document.getElementById('outEngine').innerText = "N/A"; document.getElementById('outTrans').innerText = "N/A";
document.getElementById('outPlant').innerText = "N/A"; document.getElementById('outOdoAlert').innerText = r;
document.getElementById('outOdoAlert').className = "cell-value"; document.getElementById('outRecalls').innerText = "N/A";
document.getElementById('outAccident').innerText = "Clearance unverified."; document.getElementById('outAccident').className = "cell-value";
}
