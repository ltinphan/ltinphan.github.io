const form = document.getElementById("access");
const input = document.getElementById("password");
const submit = document.getElementById("submit");
const status = document.getElementById("status");
const entry = document.getElementById("entry");
const frame = document.getElementById("experience");
const lock = document.getElementById("lock");
const utf8 = new TextEncoder();

function setUnlocked(unlocked) {
  entry.hidden = unlocked;
  frame.hidden = lock.hidden = !unlocked;
  if (unlocked) lock.focus();
  else input.focus();
}

async function getPackage() {
  const response = await fetch("./warehouse.enc", { cache: "no-store", redirect: "error" });
  if (!response.ok) throw new Error("Package unavailable");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length < 48 || new TextDecoder().decode(bytes.subarray(0, 4)) !== "TRW1") {
    throw new Error("Invalid package");
  }
  return bytes;
}

async function openPackage(bytes, password) {
  const material = await crypto.subtle.importKey("raw", password, "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: bytes.subarray(4, 20), iterations: 600_000, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["decrypt"],
  );
  return crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.subarray(20, 32), additionalData: bytes.subarray(0, 32) },
    key, bytes.subarray(32),
  );
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submit.disabled) return;
  submit.disabled = true;
  input.removeAttribute("aria-invalid");
  status.textContent = "Đang mở demo…";
  const password = utf8.encode(input.value);
  try {
    const bytes = await getPackage();
    const plain = await openPackage(bytes, password);
    const stream = new Blob([plain]).stream().pipeThrough(new DecompressionStream("gzip"));
    frame.srcdoc = await new Response(stream).text();
    input.value = "";
    status.textContent = "";
    setUnlocked(true);
  } catch (error) {
    if (error.name === "OperationError") {
      status.textContent = "Mật khẩu chưa đúng. Thử lại nhé.";
      input.setAttribute("aria-invalid", "true");
      input.select();
    } else {
      status.textContent = "Chưa tải được demo. Hãy tải lại trang và thử lại.";
    }
  } finally {
    password.fill(0);
    submit.disabled = false;
  }
});

lock.addEventListener("click", () => {
  frame.removeAttribute("srcdoc");
  setUnlocked(false);
});
