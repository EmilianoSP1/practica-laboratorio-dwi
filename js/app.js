document.addEventListener("DOMContentLoaded", () => {
  setupMenu();
  setupAgeCalculator();
  setupTemperatureConverter();
  setupTaskManager();
});

const $ = (selector) => document.querySelector(selector);
const formatNumber = (number) => Number.parseFloat(number.toFixed(2)).toString();

function showMessage(element, text, type = "") {
  element.textContent = text;
  element.className = `message ${type}`.trim();
}

function createTaskId() {
  return window.crypto?.randomUUID?.() || `task-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

function createElement(tag, props = {}, ...children) {
  const element = document.createElement(tag);

  Object.entries(props).forEach(([key, value]) => {
    if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
    else if (key in element) element[key] = value;
    else element.setAttribute(key, value);
  });

  element.append(...children);
  return element;
}

function setupMenu() {
  const toggle = $(".menu-toggle");
  const links = $(".nav-links");
  if (!toggle || !links) return;

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
}

function setupAgeCalculator() {
  const form = $("#ageForm");
  const daySelect = $("#birthDay");
  const monthSelect = $("#birthMonth");
  const yearSelect = $("#birthYear");
  const message = $("#ageMessage");
  if (!form || !daySelect || !monthSelect || !yearSelect || !message) return;

  const monthNames = "Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre".split(" ");
  const currentYear = new Date().getFullYear();

  monthNames.forEach((month, index) => monthSelect.add(new Option(month, index + 1)));
  for (let year = currentYear; year >= 1900; year--) yearSelect.add(new Option(year, year));

  function updateDays() {
    const selectedDay = Number(daySelect.value);
    const month = Number(monthSelect.value) || 1;
    const year = Number(yearSelect.value) || currentYear;
    const days = new Date(year, month, 0).getDate();

    daySelect.innerHTML = '<option value="">Dia</option>';
    for (let day = 1; day <= days; day++) daySelect.add(new Option(day, day));
    if (selectedDay && selectedDay <= days) daySelect.value = selectedDay;
  }

  monthSelect.addEventListener("change", updateDays);
  yearSelect.addEventListener("change", updateDays);
  updateDays();

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const day = Number(daySelect.value);
    const month = Number(monthSelect.value);
    const year = Number(yearSelect.value);
    const birthDate = new Date(year, month - 1, day);
    const today = new Date();

    if (!day || !month || !year) {
      showMessage(message, "Selecciona dia, mes y ano para continuar.", "error");
      return;
    }

    const invalidDate = birthDate.getFullYear() !== year || birthDate.getMonth() !== month - 1 || birthDate.getDate() !== day;
    if (invalidDate || birthDate > today) {
      showMessage(message, invalidDate ? "La fecha ingresada no es valida." : "La fecha no puede estar en el futuro.", "error");
      return;
    }

    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    if (today.getDate() < birthDate.getDate()) months--;
    if (months < 0) {
      years--;
      months += 12;
    }

    showMessage(message, `Tienes ${years} ${years === 1 ? "ano" : "anos"} y ${months} ${months === 1 ? "mes" : "meses"}.`, "success");
  });
}

function setupTemperatureConverter() {
  const form = $("#temperatureForm");
  const valueInput = $("#temperatureValue");
  const fromUnit = $("#fromUnit");
  const toUnit = $("#toUnit");
  const button = $("#convertButton");
  const message = $("#temperatureMessage");
  if (!form || !valueInput || !fromUnit || !toUnit || !button || !message) return;

  const labels = { celsius: "Celsius", fahrenheit: "Fahrenheit", kelvin: "Kelvin" };
  const minValues = { celsius: -273.15, fahrenheit: -459.67, kelvin: 0 };
  const toCelsius = {
    celsius: (value) => value,
    fahrenheit: (value) => (value - 32) * 5 / 9,
    kelvin: (value) => value - 273.15
  };
  const fromCelsius = {
    celsius: (value) => value,
    fahrenheit: (value) => value * 9 / 5 + 32,
    kelvin: (value) => value + 273.15
  };

  function validateState() {
    const filled = valueInput.value.trim() !== "" && Number.isFinite(Number(valueInput.value)) && fromUnit.value && toUnit.value;
    button.disabled = !filled;
    if (!filled) showMessage(message, "");
  }

  [valueInput, fromUnit, toUnit].forEach((field) => {
    field.addEventListener("input", validateState);
    field.addEventListener("change", validateState);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const value = Number(valueInput.value);
    if (value < minValues[fromUnit.value]) {
      showMessage(message, `${labels[fromUnit.value]} no puede ser menor que ${minValues[fromUnit.value]}.`, "error");
      return;
    }

    const result = fromCelsius[toUnit.value](toCelsius[fromUnit.value](value));
    showMessage(message, `${formatNumber(value)} ${labels[fromUnit.value]} equivalen a ${formatNumber(result)} ${labels[toUnit.value]}.`, "success");
  });

  validateState();
}

function setupTaskManager() {
  const form = $("#taskForm");
  const input = $("#taskInput");
  const list = $("#taskList");
  const message = $("#taskMessage");
  const pendingCount = $("#pendingCount");
  const completedCount = $("#completedCount");
  if (!form || !input || !list || !message || !pendingCount || !completedCount) return;

  const tasks = [
    { id: createTaskId(), descripcion: "Revisar apuntes de DWI", completada: false },
    { id: createTaskId(), descripcion: "Subir repositorio a GitHub", completada: false },
    { id: createTaskId(), descripcion: "Probar la pagina en movil", completada: true }
  ];
  let editingTaskId = "";

  function renderTasks() {
    list.innerHTML = "";

    const orderedTasks = [...tasks].sort((a, b) => Number(a.completada) - Number(b.completada));
    const pending = tasks.filter((task) => !task.completada).length;

    pendingCount.textContent = `${pending} ${pending === 1 ? "pendiente" : "pendientes"}`;
    completedCount.textContent = `${tasks.length - pending} ${(tasks.length - pending) === 1 ? "completada" : "completadas"}`;

    if (!orderedTasks.length) {
      list.append(createElement("li", { className: "empty-state", textContent: "No hay tareas registradas." }));
      return;
    }

    orderedTasks.forEach((task) => list.append(createTaskItem(task)));
  }

  function createTaskItem(task) {
    const checkbox = createElement("input", {
      type: "checkbox",
      checked: task.completada,
      "aria-label": `Cambiar estado de ${task.descripcion}`,
      onchange: () => {
        task.completada = checkbox.checked;
        editingTaskId = "";
        renderTasks();
      }
    });

    const item = createElement("li", { className: `task-item${task.completada ? " completed" : ""}` }, checkbox);

    if (editingTaskId === task.id) item.append(createEditForm(task));
    else item.append(
      createElement("span", { className: "task-title", textContent: task.descripcion }),
      createElement("button", {
        className: "task-action",
        type: "button",
        textContent: "Editar",
        onclick: () => {
          editingTaskId = task.id;
          renderTasks();
        }
      }),
      createElement("button", {
        className: "task-action delete",
        type: "button",
        textContent: "Eliminar",
        onclick: () => {
          tasks.splice(tasks.findIndex((currentTask) => currentTask.id === task.id), 1);
          editingTaskId = "";
          showMessage(message, "Tarea eliminada correctamente.", "success");
          renderTasks();
        }
      })
    );

    return item;
  }

  function createEditForm(task) {
    const editInput = createElement("input", {
      type: "text",
      maxLength: 80,
      value: task.descripcion,
      "aria-label": "Editar descripcion de la tarea"
    });
    const editForm = createElement(
      "form",
      { className: "task-edit-form" },
      editInput,
      createElement("button", { className: "primary-button", type: "submit", textContent: "Guardar" }),
      createElement("button", {
        className: "task-action",
        type: "button",
        textContent: "Cancelar",
        onclick: () => {
          editingTaskId = "";
          renderTasks();
        }
      })
    );

    editForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const description = editInput.value.trim();

      if (!description) {
        showMessage(message, "La descripcion no puede quedar vacia.", "error");
        return;
      }

      task.descripcion = description;
      editingTaskId = "";
      showMessage(message, "Tarea actualizada correctamente.", "success");
      renderTasks();
    });

    setTimeout(() => editInput.focus(), 0);
    return editForm;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const description = input.value.trim();
    if (!description) {
      showMessage(message, "Escribe una descripcion para agregar la tarea.", "error");
      return;
    }

    tasks.push({ id: createTaskId(), descripcion: description, completada: false });
    input.value = "";
    editingTaskId = "";
    showMessage(message, "Tarea agregada correctamente.", "success");
    renderTasks();
  });

  renderTasks();
}
