// אחראי: Claude
Book.add({
  id: 'megatron', title: 'שלוש הדרכים לחלק אימון', minutes: 9,
  render(el, api) {
    api.html(el, '<p>הסרטון נותן את התמונה הכללית: למה מודל שפה גדול לא נכנס ל־<bdi>GPU</bdi> אחד, למה גם כשהוא נכנס האימון איטי מדי, ומה שלוש הדרכים לחלק את העבודה. בצעדים הבאים תשחקו עם כל דרך בנפרד.</p>');
    api.video(el, { src: 'videos/megatron.mp4', title: 'הרעיון של Megatron-LM', minutes: 9 });
    api.html(el, `<h3>מה לחפש בסרטון</h3><ul>
      <li><b style="color:var(--dp)">Data parallelism</b>: מה מחולק, ומה כל <bdi>GPU</bdi> מחזיק במלואו?</li>
      <li><b style="color:var(--pp)">Pipeline parallelism</b>: מי מחכה בתחילת הצינור, ומי בסופו?</li>
      <li><b style="color:var(--tp)">Tensor parallelism</b>: מה משותף לכל ה־<bdi>GPUs</bdi>, אם המשקולות מחולקות?</li></ul>`);
  },
});
