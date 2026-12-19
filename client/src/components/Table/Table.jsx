import { cx } from '../../lib/cx.js';
import styles from './Table.module.css';

/**
 * A ruled data table. Columns declare how to render each cell; the caption is required for screen
 * readers but hidden visually (the page heading already says what the table is).
 * @param {{ caption: string, columns: { key: string, header: string, render?: (row) => any,
 *   align?: 'left' | 'right', mono?: boolean }[], rows: object[], rowKey?: (row) => string }} props
 */
export function Table({ caption, columns, rows, rowKey = (row) => row.id }) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cx(column.align === 'right' && styles.right)}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cx(column.align === 'right' && styles.right, column.mono && 'mono')}
                >
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
