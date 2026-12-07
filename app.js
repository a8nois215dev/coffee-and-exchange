const budgetInput = document.getElementById("budget");
const result = document.getElementById("result");
const breakdown = document.getElementById("breakdown");

const oldRate = 150;
let newRate = 160;

function updateCost() {
    const budget = budgetInput.valueAsNumber;

    if (!Number.isFinite(budget) || !budgetInput.validity.valid) {
        result.textContent = "仕入れ額を確認してください";
        breakdown.textContent =
            "0〜1,000,000米ドルの範囲で、小数第2位まで入力できます。";
        return;
    }

    const before = Math.round(budget * oldRate);
    const after = Math.round(budget * newRate);
    const difference = after - before;
    const rateChangePercent = (newRate - oldRate) / oldRate * 100;
    const amount = Math.abs(difference).toLocaleString("ja-JP");

    if (difference > 0) {
        result.textContent = "必要な円が " + amount + "円増えます";
    } else if (difference < 0) {
        result.textContent = "必要な円が " + amount + "円減ります";
    } else {
        result.textContent = "必要な円は変わりません";
    }

    breakdown.textContent =
        budget.toLocaleString("ja-JP") + "米ドルの支払いが、"
        + before.toLocaleString("ja-JP") + "円から"
        + after.toLocaleString("ja-JP") + "円になります。"
        + "（説明用レート：1米ドル150円 → " + newRate + "円）"
        + " 為替による円換算額の変化は"
        + rateChangePercent.toFixed(1) + "％です。";
}

budgetInput.addEventListener("input", updateCost);
updateCost();


const answerButtons = document.querySelectorAll("[data-answer]");
const quizExplanation = document.getElementById("quiz-explanation");
const quizFeedback = document.getElementById("quiz-feedback");

for (const button of answerButtons) {
    button.addEventListener("click", () => {
        const answer = button.dataset.answer;
        for (const answerButton of answerButtons) {
    answerButton.setAttribute(
        "aria-pressed",
        String(answerButton === button)
    );
}

        if (answer === "depends") {
            quizFeedback.textContent = "そのとおり。一杯の価格には、いくつもの要因があります。";
        } else if (answer === "same") {
            quizFeedback.textContent = "同じ割合で上がりそうに感じますね。価格の中身を見てみましょう。";
        } else {
            quizFeedback.textContent = "ここから、一杯の価格と為替のつながりをたどってみましょう。";
        }

        quizExplanation.hidden = false;
    });
}

const rateButtons = document.querySelectorAll("[data-rate]");

for (const button of rateButtons) {
    button.addEventListener("click", () => {
        newRate = Number(button.dataset.rate);

        for (const rateButton of rateButtons) {
            rateButton.setAttribute(
                "aria-pressed",
                String(rateButton === button)
            );
        }

        updateCost();
    });
}


const loadRatesButton = document.getElementById("load-rates");
const actualStatus = document.getElementById("actual-status");
const actualResult = document.getElementById("actual-result");
const actualDates = document.getElementById("actual-dates");
const actualDifference = document.getElementById("actual-difference");

loadRatesButton.addEventListener("click", async () => {
    loadRatesButton.disabled = true;
    actualStatus.textContent = "為替データを取得しています…";

    try {
        const startDate = new Date();
        const originalMonth = startDate.getUTCMonth();

        startDate.setUTCFullYear(startDate.getUTCFullYear() - 5);

        if (startDate.getUTCMonth() !== originalMonth) {
            startDate.setUTCDate(0);
        }

        const from = startDate.toISOString().slice(0, 10);

        const response = await fetch(
            `https://api.frankfurter.dev/v2/providers/ecb/rates?base=USD&quotes=JPY&from=${from}`
        );

        if (!response.ok) {
            throw new Error("通信に失敗しました");
        }

        const rows = await response.json();

        if (
            !Array.isArray(rows) ||
            rows.length < 2 ||
            !rows.every((row) =>
                typeof row.date === "string" &&
                Number.isFinite(row.rate) &&
                row.rate > 0
            )
        ) {
            throw new Error("データを確認できませんでした");
        }

        rows.sort((a, b) => a.date.localeCompare(b.date));

        const past = rows[0];
        const latest = rows[rows.length - 1];
        const ratio = latest.rate / past.rate;
const exchangeChange = (ratio - 1) * 100;

// 最初の観測日のレートで500円だった、という仮定のモデル
const modelPrice = Math.round(500 + 85 * (ratio - 1));

actualDates.textContent =
    past.date + "：1米ドル＝" + past.rate.toFixed(2) + "円"
    + " → " + latest.date
    + "：1米ドル＝" + latest.rate.toFixed(2) + "円";

let exchangeMessage;

if (exchangeChange > 0) {
    exchangeMessage =
        "1ドルに必要な円は、約"
        + exchangeChange.toFixed(1) + "％増えました。";
} else if (exchangeChange < 0) {
    exchangeMessage =
        "1ドルに必要な円は、約"
        + Math.abs(exchangeChange).toFixed(1) + "％減りました。";
} else {
    exchangeMessage = "両日のレートは同じでした。";
}

actualDifference.textContent =
    exchangeMessage
    + " 当時500円だった一杯に、この為替変化を当てはめると、"
    + modelPrice + "円になります。";

        actualResult.hidden = false;
        actualStatus.textContent =
            "出典：ECBの参照レート（Frankfurter経由）"
            + "｜最新の観測日：" + latest.date;
    } catch (error) {
        actualStatus.textContent =
            "取得できませんでした。時間を置いて、もう一度お試しください。";

        if (!actualResult.hidden) {
            actualStatus.textContent +=
                " 表示中の結果は、前回取得したデータによるものです。";
        }
    } finally {
        loadRatesButton.disabled = false;
    }
});


const coffeeRate = document.getElementById("coffee-rate");
const coffeeRateLabel = document.getElementById("coffee-rate-label");
const coffeePrice = document.getElementById("coffee-price");
const coffeeMonthly = document.getElementById("coffee-monthly");
const coffeeImpact = document.getElementById("coffee-impact");
const coffeeCosts = document.getElementById("coffee-costs");
const coffeeCostBar = document.getElementById("coffee-cost-bar");

const shopPolicy = document.getElementById("shop-policy");
const shopSellingPrice = document.getElementById("shop-selling-price");
const shopRemainingProfit = document.getElementById("shop-remaining-profit");

function updateCoffeePrice() {
    const rate = coffeeRate.valueAsNumber;
    const ratio = rate / 150;

    const costs = [
        { name: "豆", amount: 60 * ratio },
        { name: "輸送", amount: 10 + 10 * ratio },
        { name: "エネルギー", amount: 15 + 15 * ratio },
        { name: "人件費", amount: 150 },
        { name: "家賃・その他", amount: 140 },
        { name: "利益", amount: 100 },
    ];

    let total = 0;
    coffeeCosts.replaceChildren();

    for (const cost of costs) {
        total = total + cost.amount;

        const name = document.createElement("dt");
        const amount = document.createElement("dd");

        name.textContent = cost.name;
        amount.textContent = cost.amount.toFixed(1) + "円";
        coffeeCosts.append(name, amount);
    }
    
    coffeeCostBar.replaceChildren();

const colors = [
    "#795237",
    "#b5835a",
    "#d5b47b",
    "#52665a",
    "#a4afa4",
    "#ded4c7",
];

for (const [index, cost] of costs.entries()) {
    const segment = document.createElement("span");

    segment.style.width = (cost.amount / total * 100) + "%";
    segment.style.backgroundColor = colors[index];

    coffeeCostBar.append(segment);
}

    const price = Math.round(total);
    const reflection = Number(shopPolicy.value);
const costChange = total - 500;
const sellingPrice = Math.round(500 + costChange * reflection);

const operatingCost = total - 100;
const remainingProfit = sellingPrice - operatingCost;

shopSellingPrice.textContent =
    "あなたが払う一杯の価格は " + sellingPrice + "円";

shopRemainingProfit.textContent =
    "そのとき、お店に残る一杯あたりの利益は "
    + remainingProfit.toFixed(1) + "円"
    + "（基準は100円）";
    const exchangePercent = (ratio - 1) * 100;
const pricePercent = (price - 500) / 500 * 100;

coffeeImpact.textContent =
    "1ドルに必要な円の変化は "
    + exchangePercent.toFixed(1) + "％。"
    + "このモデルで同じ利益額を保つ価格の変化は "
    + pricePercent.toFixed(1) + "％です。";
    const monthlyDifference = (price - 500) * 30;

    coffeeRateLabel.textContent = "1米ドル＝" + rate + "円";
    coffeePrice.textContent = price + "円";

    if (monthlyDifference > 0) {
        coffeeMonthly.textContent =
            "毎日一杯、30日なら "
            + monthlyDifference.toLocaleString("ja-JP")
            + "円の負担増。";
    } else if (monthlyDifference < 0) {
        coffeeMonthly.textContent =
            "毎日一杯、30日なら "
            + Math.abs(monthlyDifference).toLocaleString("ja-JP")
            + "円の負担減。";
    } else {
        coffeeMonthly.textContent = "基準の500円と同じです。";
    }
}

coffeeRate.addEventListener("input", updateCoffeePrice);
updateCoffeePrice();

shopPolicy.addEventListener("change", updateCoffeePrice);