const inputElement = document.getElementById('japanese-input');
const displayElement = document.getElementById('english-display');
const miniMap = document.getElementById('mini-map-content');
const copyButton = document.getElementById('copy-button');
const typingSound = new Audio('typewriter.mp3'); 

let mainParagraph = null;
let isComposing = false;
const GAS_URL = "https://script.google.com/macros/s/AKfycbyE8__X8PbKrEDZx8mldZTzAe6m7jGQ2k6QTGN7S26Vjzim00w27s6fQVZZ9GS6bvqx/exec";

// プレビューを更新する関数
function updatePreview() {
    if (miniMap) {
        // メイン画面のテキストを取得して右側に反映
        miniMap.textContent = displayElement.innerText;
    }
}

// コピーボタンの処理（余計な空行を削除する版）
copyButton.addEventListener('click', () => {
    // 1. 全体のテキストを取得
    let fullText = displayElement.innerText;

    // 2. 3つ以上連続する改行を、2つの改行（通常の1回改行）に置き換える
    // ※ブラウザのinnerTextが作る「見えない空行」を整理します
    fullText = fullText.replace(/\n\n+/g, '\n');

    navigator.clipboard.writeText(fullText).then(() => {
        const originalText = copyButton.textContent;
        copyButton.textContent = "Copied!";
        setTimeout(() => copyButton.textContent = originalText, 2000);
    });
});

inputElement.addEventListener('compositionstart', () => isComposing = true);
inputElement.addEventListener('compositionend', () => isComposing = false);

inputElement.addEventListener('keydown', async function(event) {
    
    // --- 1. Shift + Backspace で消去 ---
    if (event.shiftKey && event.key === 'Backspace') {
        event.preventDefault();
        if (mainParagraph) {
            if (mainParagraph.textContent.length > 0) {
                mainParagraph.textContent = mainParagraph.textContent.slice(0, -1);
            } else {
                const prevParagraph = mainParagraph.previousElementSibling;
                if (prevParagraph && prevParagraph.tagName === 'P') {
                    mainParagraph.remove();
                    mainParagraph = prevParagraph;
                }
            }
            updatePreview(); // 消去した後にプレビューを更新
        }
        return;
    }

    // --- 2. Shift + Enter で改行 ---
    if (event.shiftKey && event.key === 'Enter') {
        event.preventDefault();
        typingSound.play();
        mainParagraph = document.createElement('p');
        displayElement.appendChild(mainParagraph);
        inputElement.value = ""; 
        window.scrollTo(0, document.body.scrollHeight);
        updatePreview(); // 改行後にプレビューを更新
        return;
    }

    // --- 3. 通常の Enter で翻訳 ---
    if (event.key === 'Enter' && !isComposing && inputElement.value.trim() !== "") {
        const japaneseText = inputElement.value;
        inputElement.value = "";
        typingSound.play();

        const placeholder = displayElement.querySelector('.placeholder');
        if (placeholder) placeholder.remove();
        
        if (!mainParagraph) {
            mainParagraph = document.createElement('p');
            displayElement.appendChild(mainParagraph);
        }

        const pen = document.createElement('span');
        pen.className = 'loading-pen';
        pen.textContent = '✒️'; 
        mainParagraph.appendChild(pen);

        try {
            const response = await fetch(`${GAS_URL}?text=${encodeURIComponent(japaneseText)}`);
            const englishText = await response.text();

            pen.remove(); 

            const span = document.createElement('span');
            span.className = 'fade-in';
            span.textContent = englishText + " ";
            mainParagraph.appendChild(span);

            updatePreview(); // 翻訳が完了した瞬間にプレビューを更新 ★重要
            window.scrollTo(0, document.body.scrollHeight);
        } catch (error) {
            if (pen) pen.remove();
            console.error("翻訳失敗:", error);
        }
    }
});