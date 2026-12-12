const SAVE_KEY = "szopik-clicker-save-v2";
const OLD_BEST_KEY = "szopik-clicker-best";

function loadGame(){
  try{
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if(saved && typeof saved === "object"){
      return {
        score:Math.max(0,Number(saved.score)||0),
        total:Math.max(0,Number(saved.total)||0),
        best:Math.max(0,Number(saved.best)||0,Number(localStorage.getItem(OLD_BEST_KEY))||0),
        clicks:Math.max(0,Number(saved.clicks)||0)
      };
    }
  }catch(error){
    console.warn("Nie udało się wczytać zapisu.",error);
  }

  return {
    score:0,
    total:0,
    best:Number(localStorage.getItem(OLD_BEST_KEY))||0,
    clicks:0
  };
}

let state = loadGame();

const $ = id => document.getElementById(id);
const format = value => Math.floor(value).toLocaleString("pl-PL");

function saveGame(){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify(state));
    localStorage.setItem(OLD_BEST_KEY,String(state.best));
  }catch(error){
    console.warn("Nie udało się zapisać gry.",error);
  }
}

function render(){
  $("score").textContent = format(state.score);
  $("best").textContent = format(state.best);
  $("total").textContent = format(state.total);
  $("clicks").textContent = format(state.clicks);
}

$("raccoon").addEventListener("click",()=>{
  state.score++;
  state.total++;
  state.clicks++;

  if(state.score > state.best){
    state.best = state.score;
  }

  $("hint").textContent = "Zdobywasz kolejne łapki!";
  $("clickEffect").textContent = "+1";
  $("clickEffect").classList.remove("show");
  void $("clickEffect").offsetWidth;
  $("clickEffect").classList.add("show");

  $("raccoon").classList.remove("clicked");
  void $("raccoon").offsetWidth;
  $("raccoon").classList.add("clicked");

  saveGame();
  render();
});

$("reset").addEventListener("click",()=>{
  if(!confirm("Czy na pewno chcesz zresetować wynik i liczbę kliknięć? Rekord pozostanie zapisany.")){
    return;
  }

  state.score = 0;
  state.total = 0;
  state.clicks = 0;

  $("hint").textContent = "Nowy wynik! Klikaj Szopika!";
  saveGame();
  render();
});

render();
saveGame();
// Polecana gra autora
const recommendedButton = document.getElementById("play-recommended");

if (recommendedButton) {
  recommendedButton.addEventListener("click", async () => {
    recommendedButton.disabled = true;
    recommendedButton.textContent = "URUCHAMIANIE...";

    try {
      await window.gameLauncher.startGame("szopik-breaker");
    } catch (error) {
      console.error("Nie udało się uruchomić Szopik Breaker:", error);
      recommendedButton.disabled = false;
      recommendedButton.textContent = "SPRÓBUJ PONOWNIE";
    }
  });
}
