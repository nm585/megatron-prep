// אחראי: Claude. מה זה Megatron, ואיך PTD-P משלב את שלוש השיטות.
Book.add({
  id: 'ptdp', part: 'חלק 1: Megatron', title: 'מה זה Megatron: שלוש השיטות יחד', minutes: 10,
  render(el, api) {
    api.html(el, `<p><bdi>Megatron-LM</bdi> היא מערכת של <bdi>NVIDIA</bdi> לאימון מודלי שפה גדולים. הגרסה הראשונה חילקה כל שכבה בין <bdi>GPUs</bdi>, כלומר <bdi>TP</bdi>. המאמר שלנו מוסיף <bdi>PP</bdi> ו־<bdi>DP</bdi>, ומראה איך להפעיל את שלוש השיטות יחד על אלפי <bdi>GPUs</bdi>. לשילוב הזה קוראים <b><bdi>PTD-P</bdi></b>: ראשי התיבות של <bdi>pipeline, tensor, data parallelism</bdi>.</p>
      <h3>למה אף שיטה לא מספיקה לבד</h3>
      <div class="why"><div data-axis="tp"><b><bdi>TP</bdi></b><p>מכניס שכבות גדולות לזיכרון, אבל מדבר בכל שכבה. לכן הוא נשאר בתוך שרת אחד.</p></div><div data-axis="pp"><b><bdi>PP</bdi></b><p>מפזר את המודל על כמה שרתים ומדבר מעט, אבל יש בו המתנה.</p></div><div data-axis="dp"><b><bdi>DP</bdi></b><p>מוסיף דוגמאות במקביל ומדבר פעם אחת ב־<bdi>batch</bdi>, אבל לא חוסך זיכרון.</p></div></div>
      <p>הסדר הוא מבפנים החוצה: <bdi>TP</bdi> בתוך כל שלב, <bdi>PP</bdi> בין השלבים, ו־<bdi>DP</bdi> משכפל את כל המבנה.</p>`);
    const stop = ptdpSim(el, api);
    api.html(el, `<p class="note">הסימולטור סופר פעולות לכל עותק, במודל של 16 שכבות וארבעה <bdi>microbatches</bdi>. <bdi>TP</bdi> מבצע שתי פעולות ב־<bdi>forward</bdi> ושתיים ב־<bdi>backward</bdi> בכל שכבה, לפי <bdi>§2.3</bdi>. אורכי הזמן הם להמחשה בלבד.</p>`);
    Talk.discuss(el, api, { q: 'יש לכם 64 <bdi>GPUs</bdi>, שמונה בכל שרת. איך הייתם מחלקים אותם בין <bdi>p</bdi>, <bdi>t</bdi> ו־<bdi>d</bdi>, ולמה?', a: ['שיקולים', 'האם המודל נכנס לזיכרון? איזו שיטה מדברת הכי הרבה, ועל איזה קישור היא יושבת? כמה המתנה מוכנים לקבל?'], b: ['מה כדאי לשים לב', 'במונה של הסימולטור <bdi>TP</bdi> מדבר הרבה יותר מכולם. לכן טבעי להשאיר אותו בתוך שרת, כלומר <bdi>t</bdi> עד 8. אין כאן תשובה אחת, ובסוף השיעור נראה מה המאמר מצא.'] });
    Talk.then(el, api, 'יש לנו את התמונה השלמה. עכשיו נכנסים למחיר של כל חלק בה.');
    api.html(el, `<details class="notes"><summary>למציגים: מה אומרים</summary><ul><li>לעבור על שלושת הכפתורים "רק <bdi>DP</bdi>", "רק <bdi>PP</bdi>", "רק <bdi>TP</bdi>", ולקשר כל אחד לסימולטור מהרענון.</li><li>לעבור ל"הכל יחד", להפעיל עד הסוף, ולעצור כשהאיחוד הסגול מתחיל.</li><li>ללחוץ על <bdi>GPU</bdi> ולשאול מה הוא מחזיק לפני שקוראים את התשובה.</li></ul></details>
      <details><summary>הציור המקורי: פיגר 2 במאמר</summary><figure class="narrow"><img src="../assets/figures/fig2.png" alt="פיגר 2: שילוב של PP ו-TP"><figcaption>פיגר 2, עמ׳ 3 · <bdi>Narayanan et al., SC ’21</bdi></figcaption></figure></details>`);
    return stop;
  },
});
