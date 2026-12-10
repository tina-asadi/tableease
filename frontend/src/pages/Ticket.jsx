import { calLink, codeSVG } from '../art.js';
import { RINFO } from '../data.js';
import { fmtD, fmtT, toMin } from '../lib.js';

// The reservation "ticket" shown after booking and on the Manage page.
export default function Ticket({ r, zone }) {
  const cancelled = r.status === 'CANCELLED';
  const label = { CANCELLED: 'Cancelled', HOLD: 'On hold', PENDING: 'Pending', SEATED: 'Seated', COMPLETED: 'Completed', NO_SHOW: 'No-show' }[r.status] || 'Confirmed';
  return (
    <div className={'ticket' + (cancelled ? ' off' : '')}>
      <div className="t-top"><b>Terracotta Table</b><span className="small">{label}</span></div>
      <h3>{r.customer_name}</h3>
      <div className="tk">
        <div><small>Date</small><b>{fmtD(r.date)}</b></div>
        <div><small>Time</small><b>{fmtT(toMin(r.start_time))}</b></div>
        <div><small>Guests</small><b>{r.party_size}</b></div>
        <div><small>Table</small><b>{r.table_code}{zone ? ' · ' + zone : ''}</b></div>
        {r.notes ? <div style={{ gridColumn: '1/-1' }}><small>Request</small><b>{r.notes}</b></div> : null}
      </div>
      <div className="cut" />
      <div className="foot">
        <span dangerouslySetInnerHTML={{ __html: codeSVG(r.reference) }} />
        <div><small style={{ letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, color: '#7a6a58' }}>Reservation</small><br /><b>{r.reference}</b><br />Quote this number at the door. The pattern is decorative, not a scannable code.</div>
      </div>
    </div>
  );
}

export const calendarHref = (r) => calLink(r, RINFO.addr);
