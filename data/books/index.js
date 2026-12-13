/* 书目：在这里登记一本书，系统就会到对应目录加载它的数据部件。
 *
 *   id     书的唯一标识（用在网址里，建议只用小写字母、数字和连字符）
 *   title  显示用书名
 *   dir    数据目录（相对于本页面）
 *   files  该目录下要加载的文件名（不含 .js），顺序加载
 *
 * 怎样新增一本书，见 docs/SCHEMA.md。
 */
LKG.catalog([
  {
    id: 'monte-cristo',
    title: '基督山伯爵',
    author: '大仲马',
    dir: 'data/books/monte-cristo/',
    files: ['book', 'characters', 'relations', 'events', 'knowledge', 'families', 'themes', 'decisions', 'chapters'],
  },
]);
