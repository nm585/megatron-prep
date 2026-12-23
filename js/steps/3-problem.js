// אחראי: Claude
Book.add({
  id: 'problem', title: 'הבעיה: המודל לא נכנס ל־GPU אחד', minutes: 3,
  render(el, api) {
    api.html(el, `<p>מודלי שפה גדלו לעשרות ומאות מיליארדי פרמטרים, ובמאמר עד טריליון. קחו מודל עם 175 מיליארד פרמטרים, בגודל של <bdi>GPT-3</bdi>. גם אם שומרים כל משקולת בשני בתים בלבד:</p>
    <div class="mem"><div class="over"><span>המשקולות לבדן: <bdi>175B × 2 bytes = 350 GB</bdi></span><i style="width:100%"></i></div><div class="cap"><span>הזיכרון של <bdi>GPU</bdi> אחד במאמר: <bdi>80 GB</bdi></span><i style="width:${80 / 350 * 100}%"></i></div></div>
    <p>וזו רק ההתחלה. באימון שומרים לכל פרמטר גם גרדיאנט ומצב של ה־<bdi>optimizer</bdi>, ובנוסף את ה־<bdi>activations</bdi>.</p>
    <div class="key"><p>גם מודל שכן נכנס היה מתאמן שנים על <bdi>GPU</bdi> אחד. לכן מאמנים על אלפים, והשאלה היא <b>איך לחלק את העבודה ביניהם</b>. המאמר מציג שלוש דרכים, ומראה איך לשלב אותן.</p></div>
    <h3>מילון קצר לפני הקריאה</h3><dl class="dl">
    <dt><bdi>weights</bdi></dt><dd>משקולות: המספרים שהמודל לומד.</dd>
    <dt><bdi>forward / backward</bdi></dt><dd>מעבר קדימה מחשב את הפלט. מעבר אחורה מחשב כמה לשנות כל משקולת.</dd>
    <dt><bdi>activations</bdi></dt><dd>תוצאות הביניים של המעבר קדימה, שנשמרות עד המעבר אחורה.</dd>
    <dt><bdi>batch / microbatch</bdi></dt><dd>הדוגמאות של צעד אימון אחד, או חלק קטן מהן.</dd>
    <dt><bdi>worker / device</bdi></dt><dd><bdi>GPU</bdi> אחד שמריץ חלק מהאימון.</dd>
    <dt><bdi>stage</bdi></dt><dd>שלב בצינור: רצף שכבות שיושב על <bdi>GPU</bdi> אחד, או על קבוצה של כמה.</dd></dl>`);
  },
});
