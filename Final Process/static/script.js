// Format currency values
function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

// Format percentage values
function formatPercentage(value) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
}

// Get color based on value
function getColor(value) {
  return value >= 0 ? "text-success" : "text-danger";
}

// Store chart instances
let priceChartInstance = null;
let yearlyChartInstance = null;

// Store the original data
let originalData = null;

// Calculate moving averages
function calculateMovingAverages(data, periods = [7, 30, 90]) {
  const maData = {};
  periods.forEach((period) => {
    maData[period] = [];
    for (let i = 0; i < data.length; i++) {
      if (i < period - 1) {
        maData[period].push(null);
      } else {
        const sum = data
          .slice(i - period + 1, i + 1)
          .reduce((a, b) => a + b, 0);
        maData[period].push(sum / period);
      }
    }
  });
  return maData;
}

// Update moving averages table
function updateMATable(data) {
  const tableBody = document.getElementById("maTableBody");
  if (!tableBody) return;

  // Get the latest year's data (2025 predictions)
  const latestData = data[data.length - 1];
  const periods = [7, 30, 90];
  tableBody.innerHTML = "";

  periods.forEach((period) => {
    // Calculate moving average for the latest period
    const maValue = latestData.avg_price; // Using predicted average price for 2025
    const previousValue = data[data.length - 2].avg_price; // Previous year's average
    const change = ((maValue - previousValue) / previousValue) * 100;
    const trend = change > 0 ? "up" : "down";

    const row = document.createElement("tr");
    row.innerHTML = `
            <td>${period}-day MA (2025)</td>
            <td>${formatCurrency(maValue)}</td>
            <td class="${getColor(change)}">${formatPercentage(change)}</td>
            <td><i class='bx bx-${trend}-arrow-alt'></i></td>
        `;
    tableBody.appendChild(row);
  });
}

// Update volatility metrics
function updateVolatilityMetrics(data) {
  const tableBody = document.getElementById("volatilityTableBody");
  if (!tableBody) return;

  // Get the latest year's data (2025 predictions)
  const latestData = data[data.length - 1];
  const previousData = data[data.length - 2];

  // Calculate volatility metrics for 2025
  const predictedVolatility = latestData.volatility;
  const priceChange =
    ((latestData.avg_price - previousData.avg_price) / previousData.avg_price) *
    100;
  const riskLevel = Math.abs(priceChange) > 50 ? "High Risk" : "Low Risk";
  const marketSentiment = priceChange > 0 ? "Bullish" : "Bearish";

  tableBody.innerHTML = `
        <tr>
            <td>Predicted Volatility (2025)</td>
            <td>${formatPercentage(predictedVolatility)}</td>
            <td>${predictedVolatility > 0.5 ? "High" : "Low"}</td>
        </tr>
        <tr>
            <td>Price Change Forecast</td>
            <td class="${getColor(priceChange)}">${formatPercentage(
    priceChange
  )}</td>
            <td>${riskLevel}</td>
        </tr>
        <tr>
            <td>Market Sentiment</td>
            <td>${marketSentiment}</td>
            <td>${marketSentiment === "Bullish" ? "Positive" : "Negative"}</td>
        </tr>
    `;
}

// Export data to CSV
function exportDataToCSV(data) {
  const headers = [
    "Year",
    "Start Price",
    "End Price",
    "Yearly Change",
    "Change %",
    "Highest Price",
    "Lowest Price",
    "Average Price",
    "Volatility",
    "Trading Days",
  ];
  const csvContent = [
    headers.join(","),
    ...data.map((row) =>
      [
        row.year,
        row.start_price,
        row.end_price,
        row.yearly_change,
        row.yearly_change_pct,
        row.highest_price,
        row.lowest_price,
        row.avg_price,
        row.volatility,
        row.trading_days,
      ].join(",")
    ),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "bitcoin_analysis.csv";
  link.click();
}

// Export chart as image
function exportChartAsImage(chartId) {
  const canvas = document.getElementById(chartId);
  const link = document.createElement("a");
  link.download = `${chartId}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

// Update yearly changes table
function updateYearlyChangesTable(data) {
  const tableBody = document.getElementById("yearlyChangesTableBody");
  if (!tableBody) {
    console.error("Table body element not found");
    return;
  }

  tableBody.innerHTML = "";

  // Add yearly data rows
  data.forEach((year) => {
    const row = document.createElement("tr");
    row.innerHTML = `
            <td>${year.year}</td>
            <td>${formatCurrency(year.start_price)}</td>
            <td>${formatCurrency(year.end_price)}</td>
            <td class="${getColor(year.yearly_change)}">${formatCurrency(
      year.yearly_change
    )}</td>
            <td class="${getColor(year.yearly_change_pct)}">${formatPercentage(
      year.yearly_change_pct
    )}</td>
            <td>${formatCurrency(year.highest_price)}</td>
            <td>${formatCurrency(year.lowest_price)}</td>
            <td>${formatCurrency(year.avg_price)}</td>
            <td>${formatCurrency(year.volatility)}</td>
            <td>${year.trading_days}</td>
        `;
    tableBody.appendChild(row);
  });
}

// Update price chart with moving averages
function updatePriceChart(data) {
  const ctx = document.getElementById("priceChart");
  if (!ctx) return;

  if (priceChartInstance) {
    priceChartInstance.destroy();
  }

  const years = data.map((d) => d.year);
  const avgPrices = data.map((d) => d.avg_price);
  const highestPrices = data.map((d) => d.highest_price);
  const lowestPrices = data.map((d) => d.lowest_price);

  const overallAvg = avgPrices.reduce((a, b) => a + b, 0) / avgPrices.length;
  const maData = calculateMovingAverages(avgPrices);

  const datasets = [
    {
      label: "Average Price",
      data: avgPrices,
      borderColor: "rgb(75, 192, 192)",
      backgroundColor: "rgba(75, 192, 192, 0.1)",
      borderWidth: 3,
      pointRadius: 4,
      fill: true,
      tension: 0.4,
    },
    {
      label: "Highest Price",
      data: highestPrices,
      borderColor: "rgb(255, 99, 132)",
      backgroundColor: "rgba(255, 99, 132, 0.1)",
      borderWidth: 2,
      borderDash: [5, 5],
      pointRadius: 3,
      fill: true,
      tension: 0.4,
    },
    {
      label: "Lowest Price",
      data: lowestPrices,
      borderColor: "rgb(54, 162, 235)",
      backgroundColor: "rgba(54, 162, 235, 0.1)",
      borderWidth: 2,
      borderDash: [5, 5],
      pointRadius: 3,
      fill: true,
      tension: 0.4,
    },
    {
      label: "Overall Average",
      data: Array(years.length).fill(overallAvg),
      borderColor: "rgb(153, 102, 255)",
      backgroundColor: "rgba(153, 102, 255, 0.1)",
      borderWidth: 2,
      borderDash: [5, 5],
      pointRadius: 0,
      fill: false,
    },
  ];

  // Add moving averages if checked
  if (document.getElementById("showMA7").checked) {
    datasets.push({
      label: "7-day MA",
      data: maData[7],
      borderColor: "rgb(255, 159, 64)",
      borderWidth: 2,
      pointRadius: 0,
      fill: false,
    });
  }
  if (document.getElementById("showMA30").checked) {
    datasets.push({
      label: "30-day MA",
      data: maData[30],
      borderColor: "rgb(75, 192, 192)",
      borderWidth: 2,
      pointRadius: 0,
      fill: false,
    });
  }
  if (document.getElementById("showMA90").checked) {
    datasets.push({
      label: "90-day MA",
      data: maData[90],
      borderColor: "rgb(153, 102, 255)",
      borderWidth: 2,
      pointRadius: 0,
      fill: false,
    });
  }

  priceChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: years,
      datasets: datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: "Bitcoin Price Trends by Year",
          font: {
            size: 16,
            weight: "bold",
          },
        },
        legend: {
          position: "top",
          labels: {
            padding: 20,
            usePointStyle: true,
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return `${context.dataset.label}: ${formatCurrency(context.raw)}`;
            },
          },
        },
        zoom: {
          zoom: {
            wheel: {
              enabled: true,
            },
            pinch: {
              enabled: true,
            },
            mode: "xy",
          },
          pan: {
            enabled: true,
            mode: "xy",
          },
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          title: {
            display: true,
            text: "Price (USD)",
            font: {
              weight: "bold",
            },
          },
          ticks: {
            callback: function (value) {
              return formatCurrency(value);
            },
          },
          grid: {
            color: "rgba(0, 0, 0, 0.1)",
          },
        },
        x: {
          title: {
            display: true,
            text: "Year",
            font: {
              weight: "bold",
            },
          },
          grid: {
            display: false,
          },
        },
      },
    },
  });
}

// Update yearly performance chart
function updateYearlyPerformanceChart(data) {
  const ctx = document.getElementById("yearlyChart");
  if (!ctx) {
    console.error("Canvas element not found");
    return;
  }

  // Destroy existing chart if it exists
  if (yearlyChartInstance) {
    yearlyChartInstance.destroy();
  }

  // Prepare data for chart
  const years = data.map((d) => d.year);
  const yearlyChanges = data.map((d) => d.yearly_change_pct);

  // Create new chart
  yearlyChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: years,
      datasets: [
        {
          label: "Yearly Change (%)",
          data: yearlyChanges,
          backgroundColor: yearlyChanges.map((value) =>
            value >= 0 ? "rgba(75, 192, 192, 0.8)" : "rgba(255, 99, 132, 0.8)"
          ),
          borderColor: yearlyChanges.map((value) =>
            value >= 0 ? "rgb(75, 192, 192)" : "rgb(255, 99, 132)"
          ),
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: "Yearly Price Change Percentage",
          font: {
            size: 16,
            weight: "bold",
          },
        },
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return `Change: ${formatPercentage(context.raw)}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Change (%)",
            font: {
              weight: "bold",
            },
          },
          ticks: {
            callback: function (value) {
              return formatPercentage(value);
            },
          },
          grid: {
            color: "rgba(0, 0, 0, 0.1)",
          },
        },
        x: {
          title: {
            display: true,
            text: "Year",
            font: {
              weight: "bold",
            },
          },
          grid: {
            display: false,
          },
        },
      },
    },
  });
}

// Update overall statistics
function updateOverallStats(data) {
  const elements = {
    dailyAvg: document.getElementById("dailyAvg"),
    weeklyAvg: document.getElementById("weeklyAvg"),
    monthlyAvg: document.getElementById("monthlyAvg"),
    quarterlyAvg: document.getElementById("quarterlyAvg"),
    highestPrice: document.getElementById("highestPrice"),
    lowestPrice: document.getElementById("lowestPrice"),
    totalDays: document.getElementById("totalDays"),
  };

  // Update values
  elements.dailyAvg.textContent = formatCurrency(data.daily_avg);
  elements.weeklyAvg.textContent = formatCurrency(data.weekly_avg);
  elements.monthlyAvg.textContent = formatCurrency(data.monthly_avg);
  elements.quarterlyAvg.textContent = formatCurrency(data.quarterly_avg);
  elements.highestPrice.textContent = formatCurrency(data.highest_price);
  elements.lowestPrice.textContent = formatCurrency(data.lowest_price);
  elements.totalDays.textContent = data.total_days;
}

// Initialize date range inputs
function initializeDateRange(data) {
  const startDate = document.getElementById("startDate");
  const endDate = document.getElementById("endDate");

  if (data && data.length > 0) {
    const dates = data.map((d) => new Date(d.year, 0, 1));
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));

    startDate.min = minDate.toISOString().split("T")[0];
    startDate.max = maxDate.toISOString().split("T")[0];
    endDate.min = minDate.toISOString().split("T")[0];
    endDate.max = maxDate.toISOString().split("T")[0];

    startDate.value = minDate.toISOString().split("T")[0];
    endDate.value = maxDate.toISOString().split("T")[0];
  }
}

// Filter data by date range
function filterDataByDateRange(data, startDate, endDate) {
  return data.filter((d) => {
    const year = new Date(d.year, 0, 1);
    return year >= startDate && year <= endDate;
  });
}

// Update all data
function updateData() {
  fetch("/api/predictions")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      if (data.yearly_changes && data.yearly_changes.length > 0) {
        originalData = data.yearly_changes;
        updateYearlyChangesTable(data.yearly_changes);
        updatePriceChart(data.yearly_changes);
        updateYearlyPerformanceChart(data.yearly_changes);
        updateOverallStats(data.overall_stats);
        updateMATable(data.yearly_changes);
        updateVolatilityMetrics(data.yearly_changes);
        initializeDateRange(data.yearly_changes);
      } else {
        console.error("No yearly changes data received");
        alert("No data available. Please try again later.");
      }
    })
    .catch((error) => {
      console.error("Error fetching data:", error);
      alert("Error loading data. Please try again later.");
    });
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  updateData();

  // Date range filter
  document.getElementById("applyDateRange").addEventListener("click", () => {
    const startDate = new Date(document.getElementById("startDate").value);
    const endDate = new Date(document.getElementById("endDate").value);

    if (originalData) {
      const filteredData = filterDataByDateRange(
        originalData,
        startDate,
        endDate
      );
      updateYearlyChangesTable(filteredData);
      updatePriceChart(filteredData);
      updateYearlyPerformanceChart(filteredData);
    }
  });

  // Moving average toggles
  ["showMA7", "showMA30", "showMA90"].forEach((id) => {
    document.getElementById(id).addEventListener("change", () => {
      if (originalData) {
        updatePriceChart(originalData);
      }
    });
  });

  // Export buttons
  document.getElementById("exportData").addEventListener("click", () => {
    if (originalData) {
      exportDataToCSV(originalData);
    }
  });

  document.getElementById("exportChart").addEventListener("click", () => {
    exportChartAsImage("priceChart");
  });
});

// Theme toggle logic
function setTheme(mode) {
  document.body.classList.remove("light-mode", "dark-mode");
  document.body.classList.add(mode + "-mode");
  localStorage.setItem("theme", mode);
  document.getElementById("themeIcon").className =
    mode === "dark" ? "bx bx-sun" : "bx bx-moon";
}

// On page load, set theme from localStorage or system preference
document.addEventListener("DOMContentLoaded", function () {
  const savedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(savedTheme || (prefersDark ? "dark" : "light"));

  document.getElementById("themeToggle").addEventListener("click", function () {
    const current = document.body.classList.contains("dark-mode")
      ? "dark"
      : "light";
    setTheme(current === "dark" ? "light" : "dark");
  });
});
