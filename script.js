const storageKey = "pulsetrack-data-v1";

const defaultData = {
  goals: {
    steps: 8000,
    calories: 500,
    minutes: 45
  },
  activities: []
};

let data;

function loadData() {
  try {
    const savedData = JSON.parse(localStorage.getItem(storageKey));

    return {
      ...defaultData,
      ...savedData,
      goals: {
        ...defaultData.goals,
        ...savedData?.goals
      }
    };
  } catch {
    return structuredClone(defaultData);
  }
}

function saveData() {
  localStorage.setItem(storageKey, JSON.stringify(data));
}

function localDate(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function totalsFor(date) {
  return data.activities
    .filter(activity => activity.date === date)
    .reduce(
      (sum, activity) => ({
        steps: sum.steps + activity.steps,
        calories: sum.calories + activity.calories,
        minutes: sum.minutes + activity.minutes
      }),
      {
        steps: 0,
        calories: 0,
        minutes: 0
      }
    );
}

function number(value) {
  return new Intl.NumberFormat().format(value);
}

function emoji(type) {
  const icons = {
    Walking: "🚶",
    Running: "🏃",
    Cycling: "🚴",
    "Strength training": "🏋️",
    Yoga: "🧘",
    Swimming: "🏊"
  };

  return icons[type] || "✨";
}

function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function updateMetric(name, value, goal, suffix = "") {
  const valueElement = document.getElementById(`${name}Value`);

  if (name === "minutes") {
    valueElement.innerHTML = `${number(value)} <small>min</small>`;
  } else {
    valueElement.textContent = number(value);
  }

  document.getElementById(`${name}GoalText`).textContent =
    `of ${number(goal)}${suffix} goal`;

  const percent = Math.min(100, Math.round((value / goal) * 100));

  document.getElementById(`${name}Percent`).textContent = `${percent}%`;

  document
    .getElementById(`${name}Ring`)
    .style.setProperty("--progress", `${percent}%`);
}

function renderDashboard() {
  const today = localDate();
  const totals = totalsFor(today);

  updateMetric("steps", totals.steps, data.goals.steps);
  updateMetric("calories", totals.calories, data.goals.calories, " kcal");
  updateMetric("minutes", totals.minutes, data.goals.minutes, " min");

  document.getElementById("todayLabel").textContent =
    new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric"
    });
}

function renderChart() {
  const chart = document.getElementById("weeklyChart");
  chart.innerHTML = "";

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + index);
    return date;
  });

  const totals = days.map(day => totalsFor(localDate(day)));

  const maxSteps = Math.max(
    data.goals.steps,
    ...totals.map(total => total.steps),
    1
  );

  const maxCalories = Math.max(
    data.goals.calories,
    ...totals.map(total => total.calories),
    1
  );

  days.forEach((day, index) => {
    const total = totals[index];

    const column = document.createElement("div");
    column.className = "day-column";

    column.innerHTML = `
      <div class="bar-pair"
        title="${number(total.steps)} steps · ${number(total.calories)} calories">
        <div class="bar steps"
          style="height:${Math.max(3, (total.steps / maxSteps) * 100)}%">
        </div>
        <div class="bar calories"
          style="height:${Math.max(3, (total.calories / maxCalories) * 100)}%">
        </div>
      </div>
      <span>${day.toLocaleDateString(undefined, { weekday: "short" })}</span>
    `;

    chart.appendChild(column);
  });
}

function renderActivities() {
  const list = document.getElementById("activityList");

  const activities = [...data.activities].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
  );

  document.getElementById("entryCount").textContent =
    `${activities.length} ${activities.length === 1 ? "entry" : "entries"}`;

  if (!activities.length) {
    list.innerHTML =
      '<p class="empty-state">No activities yet. Add your first movement above.</p>';
    return;
  }

  list.innerHTML = activities
    .map(
      activity => `
      <article class="activity-item">
        <div class="activity-type">${emoji(activity.type)}</div>

        <div>
          <p class="activity-title">${activity.type}</p>
          <p class="activity-date">${formatDate(activity.date)}</p>
        </div>

        <p class="activity-stats">
          ${number(activity.steps)} steps ·
          ${activity.minutes} min ·
          ${number(activity.calories)} kcal
        </p>

        <button
          class="delete-button"
          data-id="${activity.id}"
          type="button">
          Delete
        </button>
      </article>
    `
    )
    .join("");
}

function renderAll() {
  renderDashboard();
  renderChart();
  renderActivities();
}

function toast(message) {
  const element = document.getElementById("toast");

  element.textContent = message;
  element.classList.add("show");

  setTimeout(() => {
    element.classList.remove("show");
  }, 2300);
}

document.addEventListener("DOMContentLoaded", () => {
  data = loadData();

  const today = localDate();

  document.getElementById("activityDate").value = today;

  document.getElementById("stepsGoal").value = data.goals.steps;
  document.getElementById("caloriesGoal").value = data.goals.calories;
  document.getElementById("minutesGoal").value = data.goals.minutes;

  renderAll();

  document.getElementById("activityForm").addEventListener("submit", event => {
    event.preventDefault();

    const getValue = id => Number(document.getElementById(id).value);

    data.activities.push({
      id: crypto.randomUUID(),
      date: document.getElementById("activityDate").value,
      type: document.getElementById("exerciseType").value,
      steps: getValue("stepsInput"),
      minutes: getValue("minutesInput"),
      calories: getValue("caloriesInput"),
      createdAt: Date.now()
    });

    saveData();

    event.target.reset();
    document.getElementById("activityDate").value = today;

    renderAll();
    toast("Activity saved successfully!");
  });

  document.getElementById("goalsForm").addEventListener("submit", event => {
    event.preventDefault();

    data.goals = {
      steps: Number(document.getElementById("stepsGoal").value),
      calories: Number(document.getElementById("caloriesGoal").value),
      minutes: Number(document.getElementById("minutesGoal").value)
    };

    saveData();
    renderAll();

    toast("Daily goals updated.");
  });

  document.getElementById("activityList").addEventListener("click", event => {
    if (!event.target.matches(".delete-button")) {
      return;
    }

    data.activities = data.activities.filter(
      activity => activity.id !== event.target.dataset.id
    );

    saveData();
    renderAll();

    toast("Activity deleted.");
  });

  document.getElementById("resetButton").addEventListener("click", () => {
    const todayActivities = data.activities.filter(
      activity => activity.date === today
    );

    if (
      !todayActivities.length ||
      !confirm("Delete all activities logged today?")
    ) {
      return;
    }

    data.activities = data.activities.filter(
      activity => activity.date !== today
    );

    saveData();
    renderAll();

    toast("Today’s activities reset.");
  });
});