// Pose une question dans la console sans afficher ce qui est tapé (mots de passe).
// La question part sur stderr : on peut enregistrer le résultat du script sans y mêler les questions.
const ENTER = ['\r', '\n'];
const BACKSPACE = ['\b', '\u007f'];
const CTRL_C = '\u0003';

export function askHidden(question) {
  if (!process.stdin.isTTY) throw new Error('ce script doit être lancé dans une vraie console');

  return new Promise((resolve, reject) => {
    let answer = '';
    process.stderr.write(question);
    process.stdin.setRawMode(true); // sinon la console affiche chaque touche
    process.stdin.setEncoding('utf8');
    process.stdin.resume();

    function stop() {
      process.stdin.off('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stderr.write('\n');
    }

    function onData(chunk) {
      for (const character of chunk) {
        if (ENTER.includes(character)) {
          stop();
          resolve(answer);
          return;
        }
        if (character === CTRL_C) {
          stop();
          reject(new Error('annulé'));
          return;
        }
        if (BACKSPACE.includes(character)) answer = answer.slice(0, -1);
        else if (character >= ' ') answer += character;
      }
    }

    process.stdin.on('data', onData);
  });
}
