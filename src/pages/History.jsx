
import "./BrewedPages.css";

const money = (value) => Number(value).toFixed(2);

export default function History({ history = [] }) {
  const totalRevenue = history.reduce(
    (sum, row) => sum + Number(row.revenue),
    0
  );

  const totalProfit = history.reduce(
    (sum, row) => sum + Number(row.profit),
    0
  );

  const totalSold = history.reduce(
    (sum, row) => sum + Number(row.sold),
    0
  );

  const sortedHistory = [...history].sort(
    (a, b) => b.day - a.day
  );

  return (
    <main className="brewed-page">
      <header className="brewed-heading">
        <span className="brewed-eyebrow">
          BUSINESS PERFORMANCE
        </span>
        <h1>Business History</h1>
        <p>Review your coffee shop's daily sales and profit.</p>
      </header>

      <section className="brewed-stats">
        <div className="brewed-card">
          <span>Total Revenue</span>
          <h2>RM {money(totalRevenue)}</h2>
        </div>

        <div className="brewed-card">
          <span>Total Profit</span>
          <h2
            className={
              totalProfit < 0
                ? "brewed-negative"
                : "brewed-positive"
            }
          >
            RM {money(totalProfit)}
          </h2>
        </div>

        <div className="brewed-card">
          <span>Total Cups Sold</span>
          <h2>{totalSold}</h2>
        </div>
      </section>

      <section className="brewed-panel">
        <h2>Daily Business Records</h2>
        <p>Completed business days and their results.</p>

        <div className="brewed-table-wrap">
          <table className="brewed-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Bean Type</th>
                <th>Price</th>
                <th>Voucher</th>
                <th>Demand</th>
                <th>Cups Sold</th>
                <th>Revenue</th>
                <th>Profit</th>
              </tr>
            </thead>

            <tbody>
              {sortedHistory.length === 0 ? (
                <tr>
                  <td colSpan="8" className="brewed-empty">
                    No business history yet. Complete your
                    first day on the Dashboard.
                  </td>
                </tr>
              ) : (
                sortedHistory.map((row) => (
                  <tr key={row.id ?? row.day}>
                    <td>Day {row.day}</td>
                    <td>{row.bean_type}</td>
                    <td>RM {money(row.price)}</td>
                    <td>
                      {Math.round(Number(row.voucher_pct) * 100)}%
                    </td>
                    <td>{row.demand}</td>
                    <td>{row.sold}</td>
                    <td>RM {money(row.revenue)}</td>
                    <td
                      className={
                        row.profit < 0
                          ? "brewed-negative"
                          : "brewed-positive"
                      }
                    >
                      RM {money(row.profit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
