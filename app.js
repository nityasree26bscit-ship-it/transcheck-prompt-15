(function () {
  "use strict";

  const STORAGE_KEY = "transcheck_app_status_v1";

  const DEFAULT_TASKS = [
    {
      id: "t-country",
      stage: "Prepare",
      title: "Select destination country & authority",
      desc: "Confirm language, certification, and Apostille rules for your receiving office.",
      status: "completed"
    },
    {
      id: "t-gather",
      stage: "Prepare",
      title: "Gather official source documents",
      desc: "Collect front and back copies of birth, marriage, or academic records.",
      status: "completed"
    },
    {
      id: "t-upload",
      stage: "Upload",
      title: "Upload clear 300 DPI colour scans",
      desc: "Attach PDF/JPG files with all four corners and official stamps visible.",
      status: "completed"
    },
    {
      id: "t-verify",
      stage: "Verify",
      title: "Verify passport spelling of names & dates",
      desc: "Review applicant and family names letter-by-letter against passports.",
      status: "in_progress"
    },
    {
      id: "t-translate",
      stage: "Translate",
      title: "Complete official document translation",
      desc: "Assigned specialist translates text, stamps, seals, and handwritten notes.",
      status: "in_progress"
    },
    {
      id: "t-proofread",
      stage: "Translate",
      title: "Quality check & proofreading review",
      desc: "Second linguist verifies accuracy, formatting, and numbers against original.",
      status: "pending"
    },
    {
      id: "t-certify",
      stage: "Certify",
      title: "Attach Certificate of Translation Accuracy",
      desc: "Add signed accuracy statement, translator details, and notarisation if needed.",
      status: "pending"
    },
    {
      id: "t-deliver",
      stage: "Deliver",
      title: "Download final signed PDF or receive hard copy",
      desc: "Save backup copy and submit together with the original document.",
      status: "pending"
    }
  ];

  const STAGES = ["Prepare", "Upload", "Verify", "Translate", "Certify", "Deliver"];

  const STATUS_META = {
    pending: { label: "Pending", pillClass: "pill-amber" },
    in_progress: { label: "In Progress", pillClass: "pill-blue" },
    completed: { label: "Completed", pillClass: "pill-emerald" }
  };

  let state = {
    tasks: loadTasks(),
    filter: "all"
  };

  const els = {
    heroPercent: document.getElementById("heroPercent"),
    heroBar: document.getElementById("heroBar"),
    heroBarWrap: document.getElementById("heroBarWrap"),
    heroCounts: document.getElementById("heroCounts"),
    heroBadge: document.getElementById("heroBadge"),
    statPending: document.getElementById("statPending"),
    statInProgress: document.getElementById("statInProgress"),
    statCompleted: document.getElementById("statCompleted"),
    statPercent: document.getElementById("statPercent"),
    stageStrip: document.getElementById("stageStrip"),
    stageSummaryText: document.getElementById("stageSummaryText"),
    countAll: document.getElementById("countAll"),
    countPending: document.getElementById("countPending"),
    countInProgress: document.getElementById("countInProgress"),
    countCompleted: document.getElementById("countCompleted"),
    taskList: document.getElementById("taskList"),
    colPendingBadge: document.getElementById("colPendingBadge"),
    colProgressBadge: document.getElementById("colProgressBadge"),
    colCompletedBadge: document.getElementById("colCompletedBadge"),
    colPendingList: document.getElementById("colPendingList"),
    colProgressList: document.getElementById("colProgressList"),
    colCompletedList: document.getElementById("colCompletedList"),
    resetBtn: document.getElementById("resetBtn"),
    printBtn: document.getElementById("printBtn"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function cloneDefaults() {
    return DEFAULT_TASKS.map((t) => ({ ...t }));
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : cloneDefaults();
    } catch {
      return cloneDefaults();
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
    } catch {
      // Ignore storage errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  function getCounts() {
    const total = state.tasks.length;
    const pending = state.tasks.filter((t) => t.status === "pending").length;
    const inProgress = state.tasks.filter((t) => t.status === "in_progress").length;
    const completed = state.tasks.filter((t) => t.status === "completed").length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, pending, inProgress, completed, pct };
  }

  function renderSummary() {
    const { total, pending, inProgress, completed, pct } = getCounts();

    els.heroPercent.textContent = `${pct}%`;
    els.heroBar.style.width = `${pct}%`;
    els.heroBarWrap.setAttribute("aria-valuenow", String(pct));
    els.heroCounts.textContent = `${completed} / ${total} completed`;

    if (completed === total && total > 0) {
      els.heroBadge.textContent = "Application Complete";
    } else if (inProgress > 0) {
      els.heroBadge.textContent = "In Progress";
    } else if (completed === 0) {
      els.heroBadge.textContent = "Not Started";
    } else {
      els.heroBadge.textContent = "Pending Next Step";
    }

    els.statPending.textContent = String(pending);
    els.statInProgress.textContent = String(inProgress);
    els.statCompleted.textContent = String(completed);
    els.statPercent.textContent = `${pct}%`;

    els.countAll.textContent = String(total);
    els.countPending.textContent = String(pending);
    els.countInProgress.textContent = String(inProgress);
    els.countCompleted.textContent = String(completed);
  }

  function renderStages() {
    let completedStages = 0;

    els.stageStrip.innerHTML = STAGES.map((stageName, idx) => {
      const stageTasks = state.tasks.filter((t) => t.stage === stageName);
      const doneCount = stageTasks.filter((t) => t.status === "completed").length;
      const inProgCount = stageTasks.filter((t) => t.status === "in_progress").length;

      let stageStatus = "pending";
      let statusText = "Pending";
      if (stageTasks.length && doneCount === stageTasks.length) {
        stageStatus = "completed";
        statusText = "Completed";
        completedStages += 1;
      } else if (inProgCount > 0 || doneCount > 0) {
        stageStatus = "in_progress";
        statusText = "In Progress";
      }

      return `
        <div class="stage-node ${stageStatus}">
          <div class="stage-node-top">
            <span class="stage-dot">${stageStatus === "completed" ? "✓" : idx + 1}</span>
            <span>${doneCount}/${stageTasks.length}</span>
          </div>
          <strong>${escapeHtml(stageName)}</strong>
          <span>${statusText}</span>
        </div>`;
    }).join("");

    els.stageSummaryText.textContent = `${completedStages} of ${STAGES.length} stages completed`;
  }

  function renderTaskList() {
    const visible =
      state.filter === "all"
        ? state.tasks
        : state.tasks.filter((t) => t.status === state.filter);

    if (!visible.length) {
      els.taskList.innerHTML = `<div class="empty-state">No tasks in this status category right now.</div>`;
      return;
    }

    els.taskList.innerHTML = visible
      .map((t) => {
        const meta = STATUS_META[t.status] || STATUS_META.pending;
        return `
          <article class="task-card status-${escapeHtml(t.status)}">
            <div class="task-info">
              <div class="task-title-row">
                <span class="task-title">${escapeHtml(t.title)}</span>
                <span class="pill pill-slate">${escapeHtml(t.stage)}</span>
                <span class="pill ${meta.pillClass}">${meta.label}</span>
              </div>
              <p class="task-desc">${escapeHtml(t.desc)}</p>
            </div>
            <div class="task-controls">
              <select class="status-select" data-task-id="${escapeHtml(t.id)}" aria-label="Change status for ${escapeHtml(t.title)}">
                <option value="pending" ${t.status === "pending" ? "selected" : ""}>Pending</option>
                <option value="in_progress" ${t.status === "in_progress" ? "selected" : ""}>In Progress</option>
                <option value="completed" ${t.status === "completed" ? "selected" : ""}>Completed</option>
              </select>
            </div>
          </article>`;
      })
      .join("");
  }

  function renderColumns() {
    const pending = state.tasks.filter((t) => t.status === "pending");
    const inProgress = state.tasks.filter((t) => t.status === "in_progress");
    const completed = state.tasks.filter((t) => t.status === "completed");

    els.colPendingBadge.textContent = String(pending.length);
    els.colProgressBadge.textContent = String(inProgress.length);
    els.colCompletedBadge.textContent = String(completed.length);

    els.colPendingList.innerHTML = pending.length
      ? pending.map((t) => `<li>${escapeHtml(t.title)}</li>`).join("")
      : `<li class="empty-mini">No pending tasks.</li>`;

    els.colProgressList.innerHTML = inProgress.length
      ? inProgress.map((t) => `<li>${escapeHtml(t.title)}</li>`).join("")
      : `<li class="empty-mini">No tasks in progress.</li>`;

    els.colCompletedList.innerHTML = completed.length
      ? completed.map((t) => `<li>${escapeHtml(t.title)}</li>`).join("")
      : `<li class="empty-mini">No completed tasks yet.</li>`;
  }

  function renderAll() {
    document.querySelectorAll(".filter-tab").forEach((btn) => {
      const active = btn.dataset.filter === state.filter;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderSummary();
    renderStages();
    renderTaskList();
    renderColumns();
  }

  function bindEvents() {
    document.querySelectorAll(".filter-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.dataset.filter;
        renderAll();
      });
    });

    els.taskList.addEventListener("change", (e) => {
      const select = e.target.closest("[data-task-id]");
      if (!select) return;
      const task = state.tasks.find((t) => t.id === select.dataset.taskId);
      if (!task) return;
      task.status = select.value;
      saveTasks();
      renderAll();
      showToast(`"${task.title}" updated to ${STATUS_META[task.status].label}.`);
    });

    els.resetBtn.addEventListener("click", () => {
      state.tasks = cloneDefaults();
      state.filter = "all";
      saveTasks();
      renderAll();
      showToast("Application status reset.");
    });

    els.printBtn.addEventListener("click", () => window.print());
  }

  renderAll();
  bindEvents();
})();
