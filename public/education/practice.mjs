import { LESSONS, evaluateLesson } from "./curriculum.mjs";
const byId = id => document.getElementById(id);
const select = byId("lesson"), control = byId("control"), prediction = byId("prediction");
for (const lesson of LESSONS) {
  const option = document.createElement("option");
  option.value = lesson.id;
  option.textContent = lesson.philosophy + " · " + lesson.lore;
  select.append(option);
}
function render() {
  const lesson = LESSONS.find(l => l.id === select.value);
  byId("lore").textContent = lesson.lore;
  byId("mapping").textContent = [lesson.philosophy, lesson.science, lesson.atlas].join(" → ");
  byId("question").textContent = lesson.question;
  byId("control-label").textContent = lesson.variable;
  control.min = String(lesson.min); control.max = String(lesson.max); control.value = String(lesson.initial);
  prediction.value = ""; byId("result").textContent = "";
  byId("boundary").textContent = lesson.boundary;
  byId("philosophy-source").href = lesson.philosophySource;
  byId("science-source").href = lesson.scienceSource;
}
select.addEventListener("change",render);
byId("trial").addEventListener("submit",event => {
  event.preventDefault();
  try {
    if (!control.value || !prediction.value) throw new Error("Enter both values");
    const outcome = evaluateLesson(select.value,Number(control.value),Number(prediction.value));
    const lesson = LESSONS.find(l => l.id === select.value);
    byId("result").textContent = "Observed: " + outcome.outcome + (outcome.passed ? " — prediction matched. " : " — revise the prediction. ") + lesson.explanation;
  } catch (error) { byId("result").textContent = error.message; }
});
render();
