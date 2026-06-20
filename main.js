import { db } from "./firebase-config.js";
import {
  ref,
  onValue,
  get,
  set,
  push,
  update,
  remove
} from "https://www.gstatic.com/firebasejs/11.9.1/firebase-database.js";

const invoiceNumber = document.getElementById("invoiceNumber");
const invoiceDate = document.getElementById("invoiceDate");
const merchantName = document.getElementById("merchantName");
const driverName = document.getElementById("driverName");
const truckNumber = document.getElementById("truckNumber");
const bagCount = document.getElementById("bagCount");
const truckType = document.getElementById("truckType");

const displayBagCount = document.getElementById("displayBagCount");
const bagsFee = document.getElementById("bagsFee");
const workerFee = document.getElementById("workerFee");
const totalAmount = document.getElementById("totalAmount");

const calculateBtn = document.getElementById("calculateBtn");
const saveInvoiceBtn = document.getElementById("saveInvoiceBtn");

const exportButtons = document.getElementById("exportButtons");

const traderName = document.getElementById("traderName");
const traderPhone = document.getElementById("traderPhone");
const addTraderBtn = document.getElementById("addTraderBtn");
const tradersList = document.getElementById("tradersList");
const tradersDatalist = document.getElementById("tradersDatalist");
const searchTrader = document.getElementById("searchTrader");

const driverNameInput = document.getElementById("driverNameInput");
const driverPhone = document.getElementById("driverPhone");
const addDriverBtn = document.getElementById("addDriverBtn");
const driversList = document.getElementById("driversList");
const driversDatalist = document.getElementById("driversDatalist");
const searchDriver = document.getElementById("searchDriver");

const truckNumberInput = document.getElementById("truckNumberInput");
const truckOwner = document.getElementById("truckOwner");
const truckTypeInput = document.getElementById("truckTypeInput");
const addTruckBtn = document.getElementById("addTruckBtn");
const trucksList = document.getElementById("trucksList");
const trucksDatalist = document.getElementById("trucksDatalist");
const searchTruck = document.getElementById("searchTruck");

const receiptTrader = document.getElementById("receiptTrader");
const receiptAmount = document.getElementById("receiptAmount");
const receiptDate = document.getElementById("receiptDate");
const receiptNotes = document.getElementById("receiptNotes");
const saveReceiptBtn = document.getElementById("saveReceiptBtn");
const receiptsList = document.getElementById("receiptsList");

const merchantAccountSelect = document.getElementById("merchantAccountSelect");
const merchantSummary = document.getElementById("merchantSummary");
const merchantInvoiceCount = document.getElementById("merchantInvoiceCount");
const totalInvoicesEl = document.getElementById("totalInvoices");
const merchantReceiptCount = document.getElementById("merchantReceiptCount");
const totalReceiptsEl = document.getElementById("totalReceipts");
const merchantBalance = document.getElementById("merchantBalance");
const merchantTransactions = document.getElementById("merchantTransactions");

const invoiceCountEl = document.getElementById("invoiceCount");
const totalRevenueEl = document.getElementById("totalRevenue");
const bagsCountEl = document.getElementById("bagsCount");
const traderCountEl = document.getElementById("traderCount");
const driverCountEl = document.getElementById("driverCount");
const truckCountEl = document.getElementById("truckCount");

const reportCategory = document.getElementById("reportCategory");
const reportType = document.getElementById("reportType");
const reportFrom = document.getElementById("reportFrom");
const reportTo = document.getElementById("reportTo");
const customDateRange = document.getElementById("customDateRange");
const generateReportBtn = document.getElementById("generateReportBtn");
const reportResult = document.getElementById("reportResult");

let allTraders = [];
let allDrivers = [];
let allTrucks = [];
let allInvoices = [];
let allReceipts = [];
let currentEditId = null;
let lastSavedInvoice = null;
let currentAccountData = null;
let currentReportData = null;

window.showSection = function(sectionId) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(sectionId).classList.add('active');
  document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
  if(event && event.target) event.target.classList.add('active');
};

window.changeReportCategory = function() {
  const cat = reportCategory.value;
  const typeSelect = document.getElementById("reportType");
  typeSelect.innerHTML = '';

  if (cat === 'daily') {
    typeSelect.innerHTML = `
      <option value="daily">اليوم</option>
      <option value="weekly">هذا الاسبوع</option>
      <option value="monthly">هذا الشهر</option>
      <option value="yearly">هذا العام</option>
      <option value="custom">نطاق مخصص</option>
    `;
  } else {
    typeSelect.innerHTML = `
      <option value="all">الكل</option>
      <option value="daily">اليوم</option>
      <option value="weekly">هذا الاسبوع</option>
      <option value="monthly">هذا الشهر</option>
      <option value="yearly">هذا العام</option>
      <option value="custom">نطاق مخصص</option>
    `;
  }
};

reportType.onchange = () => {
  if (reportType.value === 'custom') {
    customDateRange.style.display = 'flex';
  } else {
    customDateRange.style.display = 'none';
  }
};

async function generateInvoiceNumber() {
  try {
    const counterRef = ref(db, "counters/invoiceNumber");
    const snap = await get(counterRef);
    let num = snap.exists() ? snap.val() : 0;
    num++;
    await set(counterRef, num);
    return `INV-${new Date().getFullYear()}-${String(num).padStart(4, "0")}`;
  } catch (error) {
    console.error("خطأ في توليد الرقم:", error);
    return null;
  }
}

function calculateInvoice(bag, type) {
  const bagCount = Number(bag) || 0;
  const bagFee = bagCount * 587.65;
  const fixed = 74000;
  const misc = 8500;
  const office = 8500;
  const worker = type === "dump" ? 35000 : 30000;
  const total = bagFee + fixed + misc + office + worker;
  return { 
    bagCount: bagCount,
    bagFee: Math.round(bagFee), 
    fixed, 
    misc, 
    office, 
    worker, 
    total 
  };
}

function displayResults(results) {
  displayBagCount.textContent = results.bagCount.toLocaleString();
  bagsFee.textContent = results.bagFee.toLocaleString();
  workerFee.textContent = results.worker.toLocaleString();
  totalAmount.textContent = results.total.toLocaleString();
}

async function saveInvoice() {
  try {
    if (!bagCount.value || !merchantName.value) {
      alert("يرجى ملء الحقول المطلوبة (التاجر والاكياس)");
      return;
    }
    const calcResults = calculateInvoice(Number(bagCount.value), truckType.value);
    const data = {
      invoiceNumber: currentEditId ? invoiceNumber.value : await generateInvoiceNumber(),
      date: invoiceDate.value || new Date().toISOString().split('T')[0],
      merchant: merchantName.value.trim(),
      driver: driverName.value.trim() || '',
      truckNumber: truckNumber.value.trim() || '',
      bagCount: Number(bagCount.value) || 0,
      truckType: truckType.value || 'surface',
      bagFee: calcResults.bagFee || 0,
      fixed: calcResults.fixed || 74000,
      misc: calcResults.misc || 8500,
      office: calcResults.office || 8500,
      worker: calcResults.worker || 30000,
      total: calcResults.total || 0,
      createdAt: currentEditId ? allInvoices.find(i => i.id === currentEditId)?.createdAt || Date.now() : Date.now()
    };

    if (currentEditId) {
      // 1. تحديث الفاتورة في جدول الفواتير العامة
      await set(ref(db, `invoices/${currentEditId}`), data);

      // 2. ترحيل وتحديث البيانات في حساب التاجر المعني
      await set(ref(db, `trader_accounts/${data.merchant}/transactions/${currentEditId}`), {
        invoiceNumber: data.invoiceNumber,
        date: data.date,
        driver: data.driver,       // اسم السائق
        bagCount: data.bagCount,   // عدد الأكياس
        total: data.total,         // المبلغ الإجمالي للفاتورة
        type: 'invoice',
        updatedAt: Date.now()
      });

      alert("تم تعديل الفاتورة وترحيل البيانات بنجاح");
      currentEditId = null;
      saveInvoiceBtn.textContent = "حفظ الفاتورة";
    } else {
      // 1. حفظ فاتورة جديدة والحصول على المعرف الفرعي الخاص بها
      const newRef = push(ref(db, "invoices"));
      const invoiceId = newRef.key;
      await set(newRef, data);
      invoiceNumber.value = data.invoiceNumber;

      // 2. ترحيل البيانات بشكل صريح ومستقل فوراً إلى حساب التاجر
      await set(ref(db, `trader_accounts/${data.merchant}/transactions/${invoiceId}`), {
        invoiceNumber: data.invoiceNumber,
        date: data.date,
        driver: data.driver,       // اسم السائق
        bagCount: data.bagCount,   // عدد الأكياس
        total: data.total,         // المبلغ الإجمالي للفاتورة
        type: 'invoice',
        createdAt: Date.now()
      });

      alert("تم حفظ الفاتورة وترحيل البيانات إلى حساب التاجر بنجاح");
    }

    lastSavedInvoice = data;
    renderPrint(data);

    // Show export buttons
    exportButtons.style.display = 'block';

  } catch (error) {
    console.error("خطأ في الحفظ والترحيل:", error);
    alert("حدث خطأ اثناء الحفظ والترحيل: " + error.message);
  }
}

window.newInvoice = function() {
  clearInvoiceForm();
  exportButtons.style.display = 'none';
  lastSavedInvoice = null;
};

window.printInvoice = function() {
  if (!lastSavedInvoice) {
    alert("احفظ الفاتورة اولاً");
    return;
  }
  const printArea = preparePrintArea("printArea");
  setTimeout(() => {
    window.print();
    setTimeout(() => hidePrintArea("printArea"), 500);
  }, 100);
};

window.exportInvoicePDF = function() {
  if (!lastSavedInvoice) {
    alert("احفظ الفاتورة اولاً");
    return;
  }
  captureAndDownload("printArea", `invoice-${lastSavedInvoice.invoiceNumber}`, 'pdf');
};

window.exportInvoicePNG = function() {
  if (!lastSavedInvoice) {
    alert("احفظ الفاتورة اولاً");
    return;
  }
  captureAndDownload("printArea", `invoice-${lastSavedInvoice.invoiceNumber}`, 'png');
};

window.editInvoice = async function(id) {
  try {
    const snap = await get(ref(db, `invoices/${id}`));
    const data = snap.val();
    if (!data) {
      alert("الفاتورة غير موجودة");
      return;
    }
    invoiceNumber.value = data.invoiceNumber || '';
    invoiceDate.value = data.date || '';
    merchantName.value = data.merchant || '';
    driverName.value = data.driver || '';
    truckNumber.value = data.truckNumber || '';
    bagCount.value = data.bagCount || '';
    truckType.value = data.truckType || 'surface';
    displayResults({
      bagCount: data.bagCount || 0,
      bagFee: data.bagFee || 0,
      worker: data.worker || 0,
      total: data.total || 0
    });
    currentEditId = id;
    saveInvoiceBtn.textContent = "تحديث الفاتورة";
    exportButtons.style.display = 'none';
    showSection('invoice');
    document.querySelectorAll('.menu-btn')[1].classList.add('active');
  } catch (error) {
    console.error("خطأ في التعديل:", error);
    alert("خطأ في تحميل الفاتورة");
  }
};

window.deleteInvoice = async function(id) {
  if (!confirm('هل انت متأكد من حذف هذه الفاتورة؟')) return;
  try {
    await remove(ref(db, `invoices/${id}`));
    alert('تم حذف الفاتورة');
  } catch (error) {
    console.error("خطأ في الحذف:", error);
    alert('فشل الحذف');
  }
};

function clearInvoiceForm() {
  invoiceNumber.value = '';
  bagCount.value = '';
  merchantName.value = '';
  driverName.value = '';
  truckNumber.value = '';
  displayBagCount.textContent = '0';
  bagsFee.textContent = '0';
  workerFee.textContent = '30,000';
  totalAmount.textContent = '0';
  currentEditId = null;
  saveInvoiceBtn.textContent = "حفظ الفاتورة";
}

function renderPrint(data) {
  const pInvoiceNumber = document.getElementById("pInvoiceNumber");
  const pDate = document.getElementById("pDate");
  const pMerchant = document.getElementById("pMerchant");
  const pDriver = document.getElementById("pDriver");
  const pTruck = document.getElementById("pTruck");
  const pBagCount = document.getElementById("pBagCount");
  const pTruckType = document.getElementById("pTruckType");
  const pBagsFee = document.getElementById("pBagsFee");
  const pWorkerFee = document.getElementById("pWorkerFee");
  const pTotal = document.getElementById("pTotal");
  const pBagCalc = document.getElementById("pBagCalc");
  const pWorkerType = document.getElementById("pWorkerType");

  if(pInvoiceNumber) pInvoiceNumber.textContent = data.invoiceNumber || '-';
  if(pDate) pDate.textContent = data.date || '-';
  if(pMerchant) pMerchant.textContent = data.merchant || '-';
  if(pDriver) pDriver.textContent = data.driver || '-';
  if(pTruck) pTruck.textContent = data.truckNumber || '-';
  if(pBagCount) pBagCount.textContent = Number(data.bagCount || 0).toLocaleString() + ' كيس';
  if(pTruckType) pTruckType.textContent = data.truckType === 'dump' ? 'قلاب' : 'سطحة';
  if(pBagsFee) pBagsFee.textContent = Number(data.bagFee || 0).toLocaleString();
  if(pWorkerFee) pWorkerFee.textContent = Number(data.worker || 0).toLocaleString();
  if(pTotal) pTotal.textContent = Number(data.total || 0).toLocaleString() + ' ريال';
  if(pBagCalc) pBagCalc.textContent = `(${Number(data.bagCount || 0).toLocaleString()} كيس × 587.65) + 74,000 ثابت`;
  if(pWorkerType) pWorkerType.textContent = `(${data.truckType === 'dump' ? 'قلاب' : 'سطحة'})`;
}

function preparePrintArea(elementId) {
  const printArea = document.getElementById(elementId);
  printArea.style.display = "block";
  printArea.style.position = "fixed";
  printArea.style.top = "-9999px";
  printArea.style.left = "-9999px";
  printArea.style.visibility = "visible";
  printArea.style.opacity = "1";
  printArea.style.width = "800px";
  return printArea;
}

function hidePrintArea(elementId) {
  const printArea = document.getElementById(elementId);
  printArea.style.display = "none";
  printArea.style.position = "";
  printArea.style.top = "";
  printArea.style.left = "";
  printArea.style.visibility = "";
  printArea.style.opacity = "";
  printArea.style.width = "";
}

async function captureAndDownload(elementId, filename, type) {
  const element = preparePrintArea(elementId);
  try {
    await document.fonts.ready;
    await new Promise(resolve => setTimeout(resolve, 500));

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: 800,
      height: element.scrollHeight
    });

    hidePrintArea(elementId);

    if (type === 'pdf') {
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgData = canvas.toDataURL('image/png');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(filename + '.pdf');
    } else if (type === 'png') {
      const link = document.createElement("a");
      link.download = filename + '.png';
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    }
  } catch (error) {
    console.error("خطأ في التصدير:", error);
    alert("حدث خطأ في التصدير: " + error.message);
    hidePrintArea(elementId);
  }
}

calculateBtn.onclick = () => {
  if (!bagCount.value) {
    alert("يرجى ادخال عدد الاكياس");
    return;
  }
  const results = calculateInvoice(Number(bagCount.value), truckType.value);
  displayResults(results);
};

saveInvoiceBtn.onclick = saveInvoice;

addTraderBtn.onclick = async () => {
  try {
    if (!traderName.value.trim()) {
      alert("يرجى ادخال اسم التاجر");
      return;
    }
    const data = {
      name: traderName.value.trim(),
      phone: traderPhone.value.trim(),
      createdAt: Date.now()
    };
    const newRef = push(ref(db, "traders"));
    await set(newRef, data);
    traderName.value = "";
    traderPhone.value = "";
    alert("تم اضافة التاجر");
  } catch (error) {
    console.error("خطأ في اضافة التاجر:", error);
    alert("خطأ في اضافة التاجر");
  }
};

window.searchTraders = function() {
  const searchTerm = searchTrader.value.toLowerCase();
  const filtered = allTraders.filter(([_, t]) => 
    t.name.toLowerCase().includes(searchTerm) || 
    (t.phone && t.phone.includes(searchTerm))
  );
  renderTraders(filtered);
};

function renderTraders(traders) {
  if (traders.length === 0) {
    tradersList.innerHTML = `
      <div class="empty-state">
        <p>لا يوجد تجار مسجلين</p>
        <p>اضف تاجراً جديداً من النموذج اعلاه</p>
      </div>
    `;
    return;
  }
  tradersList.innerHTML = traders.map(([id, t]) => `
    <div class="card" data-id="${id}">
      <div class="card-header">
        <h4>${escapeHtml(t.name)}</h4>
        <div class="card-actions">
          <button class="btn-icon" onclick="editTrader('${id}')" title="تعديل">تعديل</button>
          <button class="btn-icon" onclick="deleteTrader('${id}')" title="حذف">حذف</button>
        </div>
      </div>
      <p>${t.phone ? escapeHtml(t.phone) : '<span class="text-muted">لا يوجد رقم</span>'}</p>
      <p class="text-muted">${formatDate(t.createdAt)}</p>
    </div>
  `).join("");
}

window.editTrader = async function(id) {
  try {
    const snap = await get(ref(db, `traders/${id}`));
    const data = snap.val();
    if (!data) return;
    const newName = prompt("اسم التاجر:", data.name);
    if (newName === null) return;
    const newPhone = prompt("رقم الهاتف:", data.phone || '');
    if (newPhone === null) return;
    await update(ref(db, `traders/${id}`), {
      name: newName.trim(),
      phone: newPhone.trim()
    });
    alert("تم التعديل");
  } catch (error) {
    console.error("خطأ في التعديل:", error);
    alert("فشل التعديل");
  }
};

addDriverBtn.onclick = async () => {
  try {
    if (!driverNameInput.value.trim()) {
      alert("يرجى ادخال اسم السائق");
      return;
    }
    const data = {
      name: driverNameInput.value.trim(),
      phone: driverPhone.value.trim(),
      createdAt: Date.now()
    };
    const newRef = push(ref(db, "drivers"));
    await set(newRef, data);
    driverNameInput.value = "";
    driverPhone.value = "";
    alert("تم اضافة السائق");
  } catch (error) {
    console.error("خطأ في اضافة السائق:", error);
    alert("خطأ في اضافة السائق");
  }
};

window.searchDrivers = function() {
  const searchTerm = searchDriver.value.toLowerCase();
  const filtered = allDrivers.filter(([_, d]) => 
    d.name.toLowerCase().includes(searchTerm) || 
    (d.phone && d.phone.includes(searchTerm))
  );
  renderDrivers(filtered);
};

function renderDrivers(drivers) {
  if (drivers.length === 0) {
    driversList.innerHTML = `
      <div class="empty-state">
        <p>لا يوجد سائقين مسجلين</p>
        <p>اضف سائقاً جديداً من النموذج اعلاه</p>
      </div>
    `;
    return;
  }
  driversList.innerHTML = drivers.map(([id, d]) => `
    <div class="card" data-id="${id}">
      <div class="card-header">
        <h4>${escapeHtml(d.name)}</h4>
        <div class="card-actions">
          <button class="btn-icon" onclick="editDriver('${id}')" title="تعديل">تعديل</button>
          <button class="btn-icon" onclick="deleteDriver('${id}')" title="حذف">حذف</button>
        </div>
      </div>
      <p>${d.phone ? escapeHtml(d.phone) : '<span class="text-muted">لا يوجد رقم</span>'}</p>
      <p class="text-muted">${formatDate(d.createdAt)}</p>
    </div>
  `).join("");
}

window.editDriver = async function(id) {
  try {
    const snap = await get(ref(db, `drivers/${id}`));
    const data = snap.val();
    if (!data) return;
    const newName = prompt("اسم السائق:", data.name);
    if (newName === null) return;
    const newPhone = prompt("رقم الهاتف:", data.phone || '');
    if (newPhone === null) return;
    await update(ref(db, `drivers/${id}`), {
      name: newName.trim(),
      phone: newPhone.trim()
    });
    alert("تم التعديل");
  } catch (error) {
    console.error("خطأ في التعديل:", error);
    alert("فشل التعديل");
  }
};

addTruckBtn.onclick = async () => {
  try {
    if (!truckNumberInput.value.trim()) {
      alert("يرجى ادخال رقم القاطرة");
      return;
    }
    const data = {
      number: truckNumberInput.value.trim(),
      owner: truckOwner.value.trim(),
      type: truckTypeInput.value,
      createdAt: Date.now()
    };
    const newRef = push(ref(db, "trucks"));
    await set(newRef, data);
    truckNumberInput.value = "";
    truckOwner.value = "";
    alert("تم اضافة القاطرة");
  } catch (error) {
    console.error("خطأ في اضافة القاطرة:", error);
    alert("خطأ في اضافة القاطرة");
  }
};

window.searchTrucks = function() {
  const searchTerm = searchTruck.value.toLowerCase();
  const filtered = allTrucks.filter(([_, t]) => 
    t.number.toLowerCase().includes(searchTerm) || 
    (t.owner && t.owner.toLowerCase().includes(searchTerm))
  );
  renderTrucks(filtered);
};

function renderTrucks(trucks) {
  if (trucks.length === 0) {
    trucksList.innerHTML = `
      <div class="empty-state">
        <p>لا يوجد قواطر مسجلة</p>
        <p>اضف قاطرة جديدة من النموذج اعلاه</p>
      </div>
    `;
    return;
  }
  trucksList.innerHTML = trucks.map(([id, t]) => `
    <div class="card" data-id="${id}">
      <div class="card-header">
        <h4>${escapeHtml(t.number)}</h4>
        <div class="card-actions">
          <button class="btn-icon" onclick="editTruck('${id}')" title="تعديل">تعديل</button>
          <button class="btn-icon" onclick="deleteTruck('${id}')" title="حذف">حذف</button>
        </div>
      </div>
      <p>المالك: ${t.owner ? escapeHtml(t.owner) : '<span class="text-muted">غير محدد</span>'}</p>
      <p>النوع: ${t.type === 'dump' ? 'قلاب' : 'سطحة'}</p>
      <p class="text-muted">${formatDate(t.createdAt)}</p>
    </div>
  `).join("");
}

window.editTruck = async function(id) {
  try {
    const snap = await get(ref(db, `trucks/${id}`));
    const data = snap.val();
    if (!data) return;
    const newNumber = prompt("رقم القاطرة:", data.number);
    if (newNumber === null) return;
    const newOwner = prompt("اسم المالك:", data.owner || '');
    if (newOwner === null) return;
    await update(ref(db, `trucks/${id}`), {
      number: newNumber.trim(),
      owner: newOwner.trim()
    });
    alert("تم التعديل");
  } catch (error) {
    console.error("خطأ في التعديل:", error);
    alert("فشل التعديل");
  }
};

saveReceiptBtn.onclick = async () => {
  try {
    const trader = receiptTrader.value;
    const amount = Number(receiptAmount.value);
    const notes = receiptNotes.value.trim();
    const date = receiptDate.value || new Date().toISOString().split('T')[0];
    if (!trader || !amount || amount <= 0) {
      alert("يرجى اختيار التاجر وادخال المبلغ الصحيح");
      return;
    }
    const receiptData = {
      trader,
      amount,
      notes,
      date,
      type: "receipt",
      createdAt: Date.now()
    };
    const newRef = push(ref(db, "receipts"));
    await set(newRef, receiptData);
    receiptAmount.value = "";
    receiptNotes.value = "";
    alert("تم حفظ سند القبض بنجاح");
  } catch (error) {
    console.error("خطأ في حفظ السند:", error);
    alert("خطأ في حفظ سند القبض: " + error.message);
  }
};

function renderReceipts(receipts) {
  if (receipts.length === 0) {
    receiptsList.innerHTML = `
      <div class="empty-state">
        <p>لا يوجد سندات قبض</p>
        <p>اضف سند قبض جديد من النموذج اعلاه</p>
      </div>
    `;
    return;
  }
  receiptsList.innerHTML = receipts.map(([id, r]) => `
    <div class="card receipt-item" data-id="${id}">
      <div class="card-header">
        <h4>${Number(r.amount || 0).toLocaleString()} ريال</h4>
        <div class="card-actions">
          <button class="btn-icon" onclick="deleteReceipt('${id}')" title="حذف">حذف</button>
        </div>
      </div>
      <p>التاجر: ${escapeHtml(r.trader)}</p>
      <p>التاريخ: ${r.date || formatDate(r.createdAt)}</p>
      ${r.notes ? `<p>${escapeHtml(r.notes)}</p>` : ''}
    </div>
  `).join("");
}

window.deleteReceipt = async function(id) {
  if (!confirm('هل انت متأكد من حذف هذا السند؟')) return;
  try {
    await remove(ref(db, `receipts/${id}`));
    alert('تم حذف السند');
  } catch (error) {
    console.error("خطأ في الحذف:", error);
    alert('فشل الحذف');
  }
};

merchantAccountSelect.onchange = async () => {
  const merchantName = merchantAccountSelect.value;
  if (!merchantName) {
    merchantSummary.style.display = 'none';
    merchantTransactions.innerHTML = '';
    return;
  }
  try {
    const invoicesSnap = await get(ref(db, "invoices"));
    const invoicesData = invoicesSnap.val() || {};
    const traderInvoices = Object.values(invoicesData).filter(inv => inv.merchant === merchantName);
    const receiptsSnap = await get(ref(db, "receipts"));
    const receiptsData = receiptsSnap.val() || {};
    const traderReceipts = Object.values(receiptsData).filter(r => r.trader === merchantName);
    const totalInvoices = traderInvoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
    const totalReceipts = traderReceipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const balance = totalInvoices - totalReceipts;
    merchantInvoiceCount.textContent = traderInvoices.length;
    totalInvoicesEl.textContent = totalInvoices.toLocaleString() + ' ريال';
    merchantReceiptCount.textContent = traderReceipts.length;
    totalReceiptsEl.textContent = totalReceipts.toLocaleString() + ' ريال';
    merchantBalance.className = 'report-value';
    if (balance > 0) {
      merchantBalance.classList.add('merchant-balance-negative');
      merchantBalance.textContent = balance.toLocaleString() + ' ريال (عليك)';
    } else if (balance < 0) {
      merchantBalance.classList.add('merchant-balance-positive');
      merchantBalance.textContent = Math.abs(balance).toLocaleString() + ' ريال (لك)';
    } else {
      merchantBalance.classList.add('merchant-balance-zero');
      merchantBalance.textContent = '0 ريال (متعادل)';
    }
    merchantSummary.style.display = 'block';
    
    const allTransactions = [
      ...traderInvoices.map(inv => ({
        type: 'invoice',
        date: inv.date || formatDate(inv.createdAt),
        details: `فاتورة ${inv.invoiceNumber} - ${inv.bagCount} كيس ${inv.driver ? `(السائق: ${inv.driver})` : ''}`,
        driver: inv.driver || '-',
        debit: Number(inv.total) || 0,
        credit: 0,
        createdAt: inv.createdAt || 0
      })),
      ...traderReceipts.map(r => ({
        type: 'receipt',
        date: r.date || formatDate(r.createdAt),
        details: r.notes || 'سند قبض',
        driver: '-',
        debit: 0,
        credit: Number(r.amount) || 0,
        createdAt: r.createdAt || 0
      }))
    ];
    allTransactions.sort((a, b) => a.createdAt - b.createdAt);
    let runningBalance = 0;
    merchantTransactions.innerHTML = allTransactions.map(t => {
      runningBalance += t.debit - t.credit;
      return `
        <tr class="${t.type === 'invoice' ? 'transaction-invoice' : 'transaction-receipt'}">
          <td>${t.type === 'invoice' ? 'فاتورة' : 'قبض'}</td>
          <td>${t.date}</td>
          <td>${t.details}</td>
          <td>${t.debit > 0 ? t.debit.toLocaleString() : '-'}</td>
          <td>${t.credit > 0 ? t.credit.toLocaleString() : '-'}</td>
          <td><strong>${runningBalance.toLocaleString()}</strong></td>
        </tr>
      `;
    }).join('');

    currentAccountData = {
      merchantName,
      transactions: allTransactions,
      totalDebit: totalInvoices,
      totalCredit: totalReceipts,
      finalBalance: balance
    };

    document.getElementById("accMerchantName").textContent = merchantName;
    document.getElementById("accDate").textContent = new Date().toLocaleDateString('ar-YE');

    const accBody = document.getElementById("accTransactionsBody");
    let accBalance = 0;
    
    // تعديل كود تعبئة جدول الطباعة ليشمل تفاصيل البيان بشكل كامل (بما فيها السائق)
    accBody.innerHTML = allTransactions.map(t => {
      accBalance += t.debit - t.credit;
      return `
        <tr>
          <td class="item-name">${t.details}</td>
          <td class="item-amount">${t.debit > 0 ? t.debit.toLocaleString() : '-'}</td>
          <td class="item-amount">${t.credit > 0 ? t.credit.toLocaleString() : '-'}</td>
          <td class="item-amount"><strong>${accBalance.toLocaleString()}</strong></td>
        </tr>
      `;
    }).join('');

    document.getElementById("accTotalDebit").textContent = totalInvoices.toLocaleString();
    document.getElementById("accTotalCredit").textContent = totalReceipts.toLocaleString();
    document.getElementById("accFinalBalance").textContent = Math.abs(balance).toLocaleString() + ' ريال';

  } catch (error) {
    console.error("خطأ في حساب التاجر:", error);
    alert("خطأ في تحميل بيانات التاجر");
  }
};

window.printAccount = function() {
  if (!currentAccountData) {
    alert("اختر تاجر اولاً");
    return;
  }
  const printArea = preparePrintArea("accountPrintArea");
  setTimeout(() => {
    window.print();
    setTimeout(() => hidePrintArea("accountPrintArea"), 500);
  }, 100);
};

window.exportAccountPDF = function() {
  if (!currentAccountData) {
    alert("اختر تاجر اولاً");
    return;
  }

  // 1. إظهار مساحة الطباعة وتجهيزها بالخلفية
  const element = document.getElementById("accountPrintArea");
  if (!element) {
    alert("منطقة الطباعة غير موجودة");
    return;
  }
  
  preparePrintArea("accountPrintArea");

  // 2. مهلة قصيرة للتأكد من استقرار التصميم في المتصفح
  setTimeout(() => {
    // التقاط الجدول بكامل طوله وامتداده الحقيقي باستخدام html2canvas
    html2canvas(element, {
      scale: 2, // جودة عالية
      useCORS: true,
      logging: false,
      scrollY: -window.scrollY,
      windowHeight: element.scrollHeight // يضمن التقاط الجدول لآخر سطر
    }).then(canvas => {
      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      
      // الحصول على الأبعاد الفعلية للجدول بالبكسل لتحويلها إلى PDF ممتد
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;

      // إنشاء ملف الـ PDF بأبعاد ديناميكية مخصصة تطابق طول جدول التاجر تماماً لمنع الانقطاع
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: imgWidth > imgHeight ? 'l' : 'p',
        unit: 'px',
        format: [imgWidth, imgHeight] // الصفحة تتمدد برمجياً لتغطي كامل أسطر كشف الحساب
      });

      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      pdf.save(`كشف_حساب_${currentAccountData.merchantName}.pdf`);

      // إخفاء مساحة الحساب بعد انتهاء التحميل
      hidePrintArea("accountPrintArea");
    }).catch(err => {
      console.error("خطأ أثناء تحويل الجدول لـ PDF:", err);
      alert("حدث خطأ أثناء تصدير الملف");
      hidePrintArea("accountPrintArea");
    });
  }, 300);
};



window.exportAccountPNG = function() {
  if (!currentAccountData) {
    alert("اختر تاجر اولاً");
    return;
  }
  // 1. إظهار مساحة الحساب بالكامل
  const printArea = preparePrintArea("accountPrintArea");
  
  // 2. التقاط الصورة بعد التجهيز
  setTimeout(() => {
    captureAndDownload("accountPrintArea", `كشف_حساب_${currentAccountData.merchantName}`, 'png');
    
    // 3. إخفاء المساحة
    setTimeout(() => {
      hidePrintArea("accountPrintArea");
    }, 500);
  }, 300);
};

onValue(ref(db, "invoices"), (snap) => {
  const data = snap.val() || {};
  allInvoices = Object.entries(data).map(([id, val]) => ({id, ...val}));
  invoiceCountEl.textContent = allInvoices.length;
  const total = allInvoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
  totalRevenueEl.textContent = total.toLocaleString();
  const totalBags = allInvoices.reduce((sum, inv) => sum + (Number(inv.bagCount) || 0), 0);
  if(bagsCountEl) bagsCountEl.textContent = totalBags.toLocaleString();
});

onValue(ref(db, "traders"), (snap) => {
  try {
    const data = snap.val() || {};
    allTraders = Object.entries(data);
    traderCountEl.textContent = allTraders.length;
    tradersDatalist.innerHTML = allTraders.map(([_, t]) => 
      `<option value="${escapeHtml(t.name)}">`
    ).join("");
    receiptTrader.innerHTML = '<option value="">اختر التاجر</option>';
    allTraders.forEach(([_, t]) => {
      receiptTrader.innerHTML += `<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)}</option>`;
    });
    merchantAccountSelect.innerHTML = '<option value="">اختر التاجر</option>';
    allTraders.forEach(([_, t]) => {
      merchantAccountSelect.innerHTML += `<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)}</option>`;
    });
    renderTraders(allTraders);
  } catch (error) {
    console.error("خطأ في تحميل التجار:", error);
    tradersList.innerHTML = `<p class="error">خطأ في تحميل البيانات</p>`;
  }
});

onValue(ref(db, "drivers"), (snap) => {
  try {
    const data = snap.val() || {};
    allDrivers = Object.entries(data);
    driverCountEl.textContent = allDrivers.length;
    driversDatalist.innerHTML = allDrivers.map(([_, d]) => 
      `<option value="${escapeHtml(d.name)}">`
    ).join("");
    renderDrivers(allDrivers);
  } catch (error) {
    console.error("خطأ في تحميل السائقين:", error);
    driversList.innerHTML = `<p class="error">خطأ في تحميل البيانات</p>`;
  }
});

onValue(ref(db, "trucks"), (snap) => {
  try {
    const data = snap.val() || {};
    allTrucks = Object.entries(data);
    truckCountEl.textContent = allTrucks.length;
    trucksDatalist.innerHTML = allTrucks.map(([_, t]) => 
      `<option value="${escapeHtml(t.number)}">`
    ).join("");
    renderTrucks(allTrucks);
  } catch (error) {
    console.error("خطأ في تحميل القواطر:", error);
    trucksList.innerHTML = `<p class="error">خطأ في تحميل البيانات</p>`;
  }
});

onValue(ref(db, "receipts"), (snap) => {
  try {
    const data = snap.val() || {};
    allReceipts = Object.entries(data);
    renderReceipts(allReceipts);
  } catch (error) {
    console.error("خطأ في تحميل السندات:", error);
    receiptsList.innerHTML = `<p class="error">خطأ في تحميل البيانات</p>`;
  }
});

generateReportBtn.onclick = async () => {
  try {
    let from, to;
    const today = new Date();
    const cat = reportCategory.value;

    // 1. حساب النطاق الزمني بالملي ثانية بناءً على الفلاتر الأصلية لديك
    switch(reportType.value) {
      case 'daily':
        from = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
        to = from + 86400000;
        break;
      case 'weekly':
        const dayOfWeek = today.getDay();
        from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dayOfWeek).getTime();
        to = from + (7 * 86400000);
        break;
      case 'monthly':
        from = new Date(today.getFullYear(), today.getMonth(), 1).getTime();
        to = new Date(today.getFullYear(), today.getMonth() + 1, 1).getTime();
        break;
      case 'yearly':
        from = new Date(today.getFullYear(), 0, 1).getTime();
        to = new Date(today.getFullYear() + 1, 0, 1).getTime();
        break;
      case 'custom':
        from = new Date(reportFrom.value).getTime();
        to = new Date(reportTo.value).getTime() + 86400000;
        if (!from || !to || isNaN(from) || isNaN(to)) {
          alert("يرجى اختيار نطاق التاريخ الصحيح");
          return;
        }
        break;
      default:
        from = 0;
        to = Date.now() + 86400000;
    }

    // 2. جلب الفواتير من قاعدة البيانات وتصفيتها زمنياً وحسب التاجر المختار
    const snap = await get(ref(db, "invoices"));
    const data = snap.val() || {};
    const allInvs = Object.values(data);
    
    // جلب التاجر المحدد من القائمة الجديدة
    const merchantSelectEl = document.getElementById("reportMerchantSelect");
    const selectedMerchant = merchantSelectEl ? merchantSelectEl.value : "all";

    const invoices = allInvs.filter(inv => {
      const createdAt = Number(inv.createdAt) || 0;
      const matchDate = createdAt >= from && createdAt <= to;
      
      // إذا كان التصنيف "تقارير التجار" واختار تاجر معين، نفلتر على اسمه، عدا ذلك نأخذ الجميع
      const matchMerchant = (cat !== 'merchant' || selectedMerchant === "all" || inv.merchant === selectedMerchant);
      
      return matchDate && matchMerchant;
    });

    const repBody = document.getElementById("repTransactionsBody");
    const repTotalBags = document.getElementById("repTotalBags");
    const repTotalAmount = document.getElementById("repTotalAmount");
    const repMainTitle = document.getElementById("repMainTitle");

    // تحديث عناوين التقرير والـ Header
    let reportTitle = 'تقرير الفواتير';
    if (reportType.value === 'daily') reportTitle = 'التقرير اليومي';
    if (reportType.value === 'weekly') reportTitle = 'التقرير الأسبوعي';
    if (reportType.value === 'monthly') reportTitle = 'التقرير الشهري';

    let merchantTitleText = (cat === 'merchant' && selectedMerchant !== 'all') ? `للتاجر: ${selectedMerchant}` : "لجميع التجار";
    if (repMainTitle) {
      repMainTitle.textContent = `${reportTitle} - ${merchantTitleText}`;
    }

    // 3. التحقق من وجود فواتير
    if (invoices.length === 0) {
      repBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px;">لا توجد فواتير في هذا النطاق</td></tr>`;
      if (repTotalBags) repTotalBags.textContent = "0 كيس";
      if (repTotalAmount) repTotalAmount.textContent = "0 ريال";
      return;
    }

    let totalBagsSum = 0;
    let totalAmountSum = 0;

    // 4. بناء أسطر الجدول بالتفاصيل الكاملة المطلوبة
    repBody.innerHTML = invoices.map(inv => {
      const bags = Number(inv.bagCount) || 0;
      const total = Number(inv.total) || 0;
      
      totalBagsSum += bags;
      totalAmountSum += total;

      return `
        <tr>
          <td>${inv.invoiceNumber || '-'}</td>
          <td>${inv.date || '-'}</td>
          <td>${inv.merchant || '-'}</td>
          <td>${inv.driver || '-'}</td>
          <td>${inv.truckNumber || '-'}</td>
          <td>${bags.toLocaleString()}</td>
          <td>${total.toLocaleString()} ريال</td>
        </tr>
      `;
    }).join('');

    // 5. تحديث الإجماليات النهائية في تذييل الجدول (أكياس + رسوم كليّة)
    if (repTotalBags) repTotalBags.textContent = totalBagsSum.toLocaleString() + " كيس";
    if (repTotalAmount) repTotalAmount.textContent = totalAmountSum.toLocaleString() + " ريال";

    // حفظ بيانات التقرير الحالي لعمليات التصدير PDF و PNG
    currentReportData = {
      title: `${reportTitle} - ${merchantTitleText}`,
      invoices: invoices
    };

    if (reportResult) reportResult.style.display = "block";

  } catch (error) {
    console.error("خطأ في توليد التقرير:", error);
    alert("حدث خطأ أثناء تحميل التقرير");
  }
};


window.printReport = function() {
  if (!currentReportData) {
    alert("عرض تقرير اولاً");
    return;
  }
  const printArea = preparePrintArea("reportPrintArea");
  setTimeout(() => {
    window.print();
    setTimeout(() => hidePrintArea("reportPrintArea"), 500);
  }, 100);
};

window.exportReportPDF = function() {
  if (!currentReportData) {
    alert("عرض تقرير اولاً");
    return;
  }
  captureAndDownload("reportPrintArea", `report-${currentReportData.title}`, 'pdf');
};

window.exportReportPNG = function() {
  if (!currentReportData) {
    alert("عرض تقرير اولاً");
    return;
  }
  captureAndDownload("reportPrintArea", `report-${currentReportData.title}`, 'png');
};

window.deleteTrader = async function(id) {
  if (!confirm('هل انت متأكد من حذف هذا التاجر؟')) return;
  try {
    await remove(ref(db, `traders/${id}`));
    alert('تم الحذف');
  } catch (error) {
    console.error("خطأ في الحذف:", error);
    alert('فشل الحذف');
  }
};

window.deleteDriver = async function(id) {
  if (!confirm('هل انت متأكد من حذف هذا السائق؟')) return;
  try {
    await remove(ref(db, `drivers/${id}`));
    alert('تم الحذف');
  } catch (error) {
    console.error("خطأ في الحذف:", error);
    alert('فشل الحذف');
  }
};

window.deleteTruck = async function(id) {
  if (!confirm('هل انت متأكد من حذف هذه القاطرة؟')) return;
  try {
    await remove(ref(db, `trucks/${id}`));
    alert('تم الحذف');
  } catch (error) {
    console.error("خطأ في الحذف:", error);
    alert('فشل الحذف');
  }
};

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(timestamp) {
  if (!timestamp) return 'غير معروف';
  const date = new Date(Number(timestamp));
  if (isNaN(date.getTime())) return 'تاريخ غير صالح';
  return date.toLocaleDateString('ar-YE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

invoiceDate.value = new Date().toISOString().split('T')[0];
receiptDate.value = new Date().toISOString().split('T')[0];
reportFrom.value = new Date().toISOString().split('T')[0];
reportTo.value = new Date().toISOString().split('T')[0];

window.addEventListener('load', () => {
  console.log("الصفحة محملة");
  if (typeof html2canvas === 'undefined') {
    console.warn("html2canvas لم تحمل بعد");
  } else {
    console.log("html2canvas محملة");
  }
  if (typeof window.jspdf === 'undefined') {
    console.warn("jsPDF لم تحمل بعد");
  } else {
    console.log("jsPDF محملة");
  }
});
// ==========================================
// دوال التحكم بالتقارير وتصديرها (جديد)
// ==========================================

// 1. دالة التحكم في إظهار قائمة التجار عند اختيار تقارير التجار
window.changeReportCategory = function() {
  const category = document.getElementById("reportCategory").value;
  const merchantSelect = document.getElementById("reportMerchantSelect");
  
  if (!merchantSelect) return;

  if (category === "merchant") {
    merchantSelect.style.display = "inline-block";
    // تعبئة القائمة بالتجار المتوفرين بالنظام تلقائياً إذا كانت فارغة
    if (merchantSelect.options.length <= 1 && typeof allTraders !== 'undefined') {
      merchantSelect.innerHTML = '<option value="all">حسب الجميع (كل التجار)</option>';
      allTraders.forEach(([_, t]) => {
        const opt = document.createElement('option');
        opt.value = t.name;
        opt.textContent = t.name;
        merchantSelect.appendChild(opt);
      });
    }
  } else {
    merchantSelect.style.display = "none";
    merchantSelect.value = "all";
  }
};

// 2. دالة طباعة التقارير فوراً
window.printReport = function() {
  const element = document.getElementById("reportPrintArea");
  if (!element || !element.innerHTML.trim() || document.getElementById("repTransactionsBody").children.length === 0) {
    alert("يرجى عرض التقرير أولاً واحتوائه على بيانات للطباعة");
    return;
  }
  
  // حفظ التنسيق الأصلي
  const originalContent = document.body.innerHTML;
  const printContent = element.outerHTML;
  
  // استبدال محتوى الصفحة بالتقرير فقط لضمان طباعة نظيفة
  document.body.innerHTML = `<div dir="rtl" style="padding:20px; background:#fff;">${printContent}</div>`;
  
  window.print();
  
  // إعادة محتوى الموقع الأصلي وإعادة ربط الأحداث
  document.body.innerHTML = originalContent;
  window.location.reload(); // لإعادة تفعيل الحساسات والأزرار بكفاءة
};

// 3. دالة تصدير تقرير PDF بدقة عالية ومتوافقة مع الحاوية الجديدة
window.exportReportPDF = function() {
  const element = document.getElementById("reportPrintArea");
  if (!element || document.getElementById("repTransactionsBody").children.length === 0) {
    alert("لا توجد بيانات لتصديرها كـ PDF، يرجى عرض التقرير أولاً");
    return;
  }
  
  // إشعار مستخدم مؤقت
  const title = currentReportData ? currentReportData.title : 'تقرير_الفواتير';
  
  html2canvas(element, {
    scale: 2, // رفع الجودة لمنع التشوش في النصوص العربية
    useCORS: true,
    logging: false
  }).then(canvas => {
    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    const { jsPDF } = window.jspdf;
    
    // إنشاء ملف PDF متناسق مع أبعاد الصورة المولدة
    const pdf = new jsPDF({
      orientation: canvas.width > canvas.height ? 'l' : 'p',
      unit: 'px',
      format: [canvas.width, canvas.height]
    });
    
    pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width, canvas.height);
    pdf.save(`${title}.pdf`);
  }).catch(err => {
    console.error("خطأ أثناء تحويل التقرير لـ PDF:", err);
    alert("حدث خطأ أثناء تصدير ملف PDF");
  });
};

// 4. دالة تصدير تقرير PNG كصورة كاملة واضحة
window.exportReportPNG = function() {
  const element = document.getElementById("reportPrintArea");
  if (!element || document.getElementById("repTransactionsBody").children.length === 0) {
    alert("لا توجد بيانات لتصديرها كصورة، يرجى عرض التقرير أولاً");
    return;
  }

  const title = currentReportData ? currentReportData.title : 'تقرير_الفواتير';

  html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false
  }).then(canvas => {
    const link = document.createElement('a');
    link.download = `${title}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }).catch(err => {
    console.error("خطأ تصدير صورة التقرير:", err);
    alert("حدث خطأ أثناء تصدير الصورة");
  });
};
// 2. دالة طباعة التقارير المحدثة المتوافقة مع التطبيقات والمتصفحات
window.printReport = function() {
  const element = document.getElementById("reportPrintArea");
  if (!element || document.getElementById("repTransactionsBody").children.length === 0) {
    alert("يرجى عرض التقرير أولاً واحتوائه على بيانات للطباعة");
    return;
  }
  
  // فتح نافذة جديدة منبثقة لطباعة نظيفة ومتوافقة مع كافة أنواع التطبيقات والمتصفحات
  const printWindow = window.open('', '_blank', 'height=600,width=800');
  
  printWindow.document.write('<html><head><title>طباعة التقرير</title>');
  // جلب ملف الستايل الخاص بك لضمان ظهور جداول التقرير بشكل منسق وملون في الطباعة
  printWindow.document.write('<link rel="stylesheet" href="style.css">');
  printWindow.document.write('</head><body dir="rtl" style="padding:20px; background:#fff;">');
  printWindow.document.write(element.outerHTML);
  printWindow.document.write('</body></html>');
  
  printWindow.document.close();
  
  // الانتظار قليلاً حتى يتم تحميل التنسيقات ثم استدعاء أمر الطباعة
  printWindow.onload = function() {
    printWindow.print();
    printWindow.close();
  };
};
