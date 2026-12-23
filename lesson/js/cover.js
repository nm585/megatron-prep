// אחראי: Claude. הכריכה היא ציר זמן אמיתי של 1F1B, מחושב באותה לוגיקה של הסימולטור.
{
  const s = Schedule.run({ kind: '1f1b', p: 4, m: 8 }), W = 1100, x = t => t / s.total * W; let o = '';
  for (let i = 0; i < 4; i++) o += `<rect x="0" y="${i * 52}" width="${W}" height="46" fill="light-dark(#c9c7d3,#454357)"/>`;
  s.jobs.forEach(j => { o += `<rect x="${x(j.start) + 1}" y="${j.gpu * 52}" width="${x(j.end - j.start) - 2}" height="46" rx="4" fill="var(--${j.type === 'F' ? 'fw' : 'bw'})"/><text x="${x((j.start + j.end) / 2)}" y="${j.gpu * 52 + 29}" text-anchor="middle" fill="var(--on)" style="font:600 17px Rubik,Arial">${j.micro + 1}</text>`; });
  document.getElementById('cover-art').innerHTML = `<svg viewBox="0 0 ${W} 236" role="img" aria-label="Timeline of four GPUs and eight microbatches"><g>${o}</g><text x="${W}" y="230" text-anchor="end" style="font:500 16px Rubik,Arial" fill="var(--mut)">Four GPUs, eight microbatches. Grey is the time spent waiting.</text></svg>`;
}
