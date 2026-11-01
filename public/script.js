const modal = document.querySelector(".modal");
const headerBtn = document.querySelector(".header__btn");
const modalCancel = document.querySelector(".modal__cancel");
const categorySelect = document.querySelector(".category__select");
const titleInput = document.querySelector(".modal__input");
const typeSelect = document.querySelector(".type__select");
const dateInput = document.querySelector(".input__date");
const modalApply = document.querySelector(".modal__apply");
const amountInput = document.querySelector(".modal__amount");
const modalForm = document.querySelector(".modal__form");
const tableTemplate = document.querySelector(".table__template");
const tableBody = document.querySelector(".table__exemple");
const spanIncome = document.querySelector(".span__income");
const spanExpense = document.querySelector(".span__expense");
const spanBalance = document.querySelector(".span__balance");
const spanDate = document.querySelector(".span__date");

headerBtn.onclick = openModal;
modalCancel.onclick = closeModal;
modalForm.onsubmit = createOperation;

function openModal() {
  modal.classList.add("modal__active");
}

function closeModal() {
  modal.classList.remove("modal__active");
}

function loadCategories() {
  fetch("/api/categories")
    .then((res) => res.json()) //для преобразования
    .then((data) => {
      console.log(data);
      data.forEach((element) => {
        const option = document.createElement("option");
        option.value = element.id;
        option.innerHTML = element.name;
        categorySelect.append(option);
      });
    });
}

loadCategories();
loadOperations();
loadStats();

function createOperation(event) {
  event.preventDefault(); //отменяем действие, которое возникает при событии по умолчанию (перезагрузка страницы конкретно в этом случае)

  const title = titleInput.value;
  const type = typeSelect.value;
  const date = dateInput.value;
  const categoryId = +categorySelect.value;
  const amount = +amountInput.value;

  fetch("/api/transactions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, amount, type, date, categoryId }),
  })
    .then((res) => res.json())
    .then((data) => {
      console.log(data);
      loadOperations();
      closeModal();
    });
}

function loadOperations() {
  fetch("/api/transactions")
    .then((res) => res.json())
    .then((data) => {
      console.log(data);
      tableBody.innerHTML = null;
      data.forEach((element) => {
        const clone = tableTemplate.content.cloneNode(true);
        const cloneTitle = clone.querySelector(".item__title");
        const cloneAmount = clone.querySelector(".item__amount");
        const cloneType = clone.querySelector(".item__type");
        const cloneCategory = clone.querySelector(".item__category");
        const cloneDate = clone.querySelector(".item__date");
        const cloneDeleteBtn = clone.querySelector(".delete__btn");

        cloneTitle.innerHTML = element.title;
        cloneAmount.innerHTML = formatMoney(element.amount);
        cloneType.innerHTML = element.type === "income" ? "+" : "-";
        cloneCategory.innerHTML = element.category_name;
        cloneDate.innerHTML = element.date;
        cloneDeleteBtn.onclick = () => {
          if (confirm("Вы уверены что хотите удалить операцию?")) {
            deleteOperation(element.id);
          }
        };

        tableBody.append(clone);
      });
      loadStats();
    });
}

function loadStats() {
  fetch("/api/stats")
    .then((res) => res.json())
    .then((data) => {
      console.log(data);
      spanIncome.innerHTML = formatMoney(data.income);
      spanExpense.innerHTML = formatMoney(data.expense);
      spanBalance.innerHTML = formatMoney(data.balance);
      spanDate.innerHTML = new Date().toLocaleDateString("ru-RU");
    });
}

function formatMoney(num) {
  return num.toLocaleString("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 2,
  });
}

function deleteOperation(id) {
  fetch(`/api/transactions/${id}`, { method: "DELETE" })
    .then((res) => res.json())
    .then((data) => {
      console.log(data);
      alert("Операция успешно удалена!");
      loadOperations();
    });
}
