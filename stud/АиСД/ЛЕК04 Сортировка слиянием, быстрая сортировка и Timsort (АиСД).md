---
cssclasses:
  - page-normal
  - th-it
  - title-capsule
tags:
  - АиСД
  - лекция
Часть: Теория
Дата: 2026-10-07
Глава: 7. Сортировки
Семестр: 3
Оглавление: true
Источники:
---

```dataviewjs
dv.view("99 Settings/Scripts/conspect-head")
```

# Сортировка слиянием, быстрая сортировка и Timsort

> В лекции разобраны две эффективные сортировки по принципу «разделяй и властвуй» — сортировка слиянием (merge sort) и быстрая сортировка (quick sort) с разбиением Ломуто, а также гибридная сортировка Timsort: поиск run, подсчёт minrun, бинарные вставки, стек run с правилами слияния и режим галопа. Для сортировки слиянием выведена оценка $T = O(n \log n)$ по дереву разбиения и $S = O(n)$ на хранение копий. С прошлой лекции напоминание: элементарные сортировки работают за $O(n^2)$.

## 1. Сортировка слиянием (Merge Sort)

##### <span class="m-alg">Алгоритм 1.1</span> Сортировка слиянием

Идея «разделяй и властвуй»: отрезок $arr[p..r]$ делится пополам в точке $q = \lfloor (p + r)/2 \rfloor$, обе половины рекурсивно сортируются, затем две отсортированные половины сливаются в одну процедурой `merge`. Рекурсия останавливается на отрезке из одного элемента ($p \ge r$) — он уже отсортирован.

Порядок шагов:
1. Если $p < r$, найти середину $q = \lfloor (p + r)/2 \rfloor$.
2. Рекурсивно отсортировать левую половину $arr[p..q]$.
3. Рекурсивно отсортировать правую половину $arr[q+1..r]$.
4. Слить половины: `merge(arr, p, q, r)`.

Первый вызов — `mergeSort(arr, 0, n - 1)`.

##### <span class="m-alg">Алгоритм 1.2</span> Слияние двух отсортированных частей (merge)

1. Скопировать левую половину $arr[p..q]$ в массив `left`, правую $arr[q+1..r]$ — в массив `right`.
2. В конец каждого массива дописать **сигнальный элемент** $\infty$: он больше любого реального значения, поэтому массив, который закончился первым, больше никогда не «выиграет» сравнение, и проверять выход за границы не нужно.
3. Пройти $k$ от $p$ до $r$ с указателями $i = 0$ в `left` и $j = 0$ в `right`: в $arr[k]$ записать меньший из $left[i]$ и $right[j]$ и сдвинуть указатель того массива, откуда взят элемент.

За один проход заполняются все $r - p + 1$ позиций, поэтому слияние работает за $O(n)$.

```cpp
#include <vector>
#include <limits>

void merge(std::vector<int>& arr, int p, int q, int r) {
    std::vector<int> left(arr.begin() + p, arr.begin() + q + 1);
    std::vector<int> right(arr.begin() + q + 1, arr.begin() + r + 1);
    left.push_back(std::numeric_limits<int>::max());   // ∞ — сигнальный элемент
    right.push_back(std::numeric_limits<int>::max());
    for (int k = p, i = 0, j = 0; k <= r; ++k) {
        if (left[i] <= right[j]) {
            arr[k] = left[i];
            ++i;
        } else {
            arr[k] = right[j];
            ++j;
        }
    }
}

void mergeSort(std::vector<int>& arr, int p, int r) {
    if (p < r) {
        int q = (p + r) / 2;
        mergeSort(arr, p, q);
        mergeSort(arr, q + 1, r);
        merge(arr, p, q, r);
    }
}
```

>[!example]- Оригинал (псевдокод)
>```text
>sort(arr[], p, r)
>    if p < r:
>        q = (p + r) / 2
>        sort(arr[], p, q)
>        sort(arr[], q + 1, r)
>        merge(arr, p, q, r)
>
>merge(arr[], p, q, r)
>    left = copy(arr, p, q + 1)
>    right = copy(arr, q + 1, r)
>    left[q] = ∞
>    right[r] = ∞
>    for (int k = p, i = 0, j = 0; k <= r; k++)
>        if left[i] < right[j]:
>            arr[k] = left[i]
>            i++
>        else:
>            arr[k] = right[j]
>            j++
>```

>[!example]- Python
>```python
>import math
>
>def merge(arr: list[int], p: int, q: int, r: int) -> None:
>    left = arr[p:q + 1] + [math.inf]
>    right = arr[q + 1:r + 1] + [math.inf]
>    i = j = 0
>    for k in range(p, r + 1):
>        if left[i] <= right[j]:
>            arr[k] = left[i]
>            i += 1
>        else:
>            arr[k] = right[j]
>            j += 1
>
>def merge_sort(arr: list[int], p: int, r: int) -> None:
>    if p < r:
>        q = (p + r) // 2
>        merge_sort(arr, p, q)
>        merge_sort(arr, q + 1, r)
>        merge(arr, p, q, r)
>```

>[!example]- Go
>```go
>package main
>
>import "math"
>
>func merge(arr []int, p, q, r int) {
>    left := append(append([]int{}, arr[p:q+1]...), math.MaxInt)
>    right := append(append([]int{}, arr[q+1:r+1]...), math.MaxInt)
>    i, j := 0, 0
>    for k := p; k <= r; k++ {
>        if left[i] <= right[j] {
>            arr[k] = left[i]
>            i++
>        } else {
>            arr[k] = right[j]
>            j++
>        }
>    }
>}
>
>func mergeSort(arr []int, p, r int) {
>    if p < r {
>        q := (p + r) / 2
>        mergeSort(arr, p, q)
>        mergeSort(arr, q+1, r)
>        merge(arr, p, q, r)
>    }
>}
>```

Время: худшее $O(n \log n)$, среднее $O(n \log n)$, лучшее $O(n \log n)$; Память: $O(n)$; Устойчивость: да (при сравнении `<=`); In-place: нет.

##### <span class="m-note">Замечание 1.1</span> Индексы и сравнение в псевдокоде с доски

- `left[q] = ∞` и `right[r] = ∞` — запись сокращённая: сигнальный элемент ставится **в конец** скопированного массива, то есть на позицию $q - p + 1$ в `left` и $r - q$ в `right`. Так же `copy(arr, q + 1, r)` должна захватывать $arr[r]$ включительно.
- На доске сравнение `left[i] < right[j]`. При равных элементах тогда первым берётся элемент из **правой** половины, и равные элементы меняются местами — сортировка становится **неустойчивой**. В коде выше стоит `<=`: при равенстве берётся левый элемент, порядок равных сохраняется.
- Сигнальный $\infty$ работает, только если в данных нет самого максимального значения типа (`INT_MAX`). Вариант без сигнальных элементов: сливать, пока не кончится один из массивов, а остаток второго дописать в конец.

⚠️ Проверить: `<` на доске — описка или преподаватель специально показывал неустойчивый вариант.

##### <span class="m-stm">Утверждение 1.1</span> Сложность сортировки слиянием

$$
T(n) = 2\,T\!\left(\frac{n}{2}\right) + O(n) \implies T(n) = O(n \log n), \qquad S(n) = O(n)
$$

Массив делится пополам, пока не останутся отрезки из одного элемента, — это $\log n$ уровней дерева разбиения. На каждом уровне слияния вместе обрабатывают все $n$ элементов, то есть уровень стоит $O(n)$. Дополнительная память $O(n)$ уходит на хранение копий (`left`, `right`) исходного массива при слиянии.

>[!figure] Рисунок: дерево разбиения сортировки слиянием
>Массив из 8 элементов делится до одиночных элементов: 4 уровня, $\log_2 8 = 3$ деления; каждый уровень — $O(n)$ работы.

<svg viewBox="0 0 480 218" width="480" style="max-width:100%;display:block;margin:6px auto" xmlns="http://www.w3.org/2000/svg"><rect x="182.0" y="18" width="176" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><line x1="204.0" y1="21" x2="204.0" y2="37" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="226.0" y1="21" x2="226.0" y2="37" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="248.0" y1="21" x2="248.0" y2="37" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="270.0" y1="21" x2="270.0" y2="37" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="292.0" y1="21" x2="292.0" y2="37" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="314.0" y1="21" x2="314.0" y2="37" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="336.0" y1="21" x2="336.0" y2="37" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><text x="438" y="29.0" dominant-baseline="central" style="fill:var(--arc-teal);font-size:12px;font-weight:700;font-family:var(--font-interface)">O(n)</text><rect x="175.0" y="64" width="88" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><line x1="197.0" y1="67" x2="197.0" y2="83" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="219.0" y1="67" x2="219.0" y2="83" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="241.0" y1="67" x2="241.0" y2="83" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><rect x="277.0" y="64" width="88" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><line x1="299.0" y1="67" x2="299.0" y2="83" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="321.0" y1="67" x2="321.0" y2="83" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><line x1="343.0" y1="67" x2="343.0" y2="83" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><text x="438" y="75.0" dominant-baseline="central" style="fill:var(--arc-teal);font-size:12px;font-weight:700;font-family:var(--font-interface)">O(n)</text><rect x="161.0" y="110" width="44" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><line x1="183.0" y1="113" x2="183.0" y2="129" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><rect x="219.0" y="110" width="44" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><line x1="241.0" y1="113" x2="241.0" y2="129" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><rect x="277.0" y="110" width="44" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><line x1="299.0" y1="113" x2="299.0" y2="129" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><rect x="335.0" y="110" width="44" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><line x1="357.0" y1="113" x2="357.0" y2="129" style="stroke:var(--arc-blue);stroke-width:1.2;opacity:.6"/><text x="438" y="121.0" dominant-baseline="central" style="fill:var(--arc-teal);font-size:12px;font-weight:700;font-family:var(--font-interface)">O(n)</text><rect x="133.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><rect x="169.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><rect x="205.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><rect x="241.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><rect x="277.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><rect x="313.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><rect x="349.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><rect x="385.0" y="156" width="22" height="22" rx="6" style="fill:var(--arc-surface-2);stroke:var(--arc-blue);stroke-width:2"/><text x="438" y="167.0" dominant-baseline="central" style="fill:var(--arc-teal);font-size:12px;font-weight:700;font-family:var(--font-interface)">O(n)</text><path d="M60 18 h-8 V178 h8" style="fill:none;stroke:var(--arc-orange);stroke-width:2"/><text x="38" y="98.0" text-anchor="middle" dominant-baseline="central" style="fill:var(--arc-orange);font-size:13px;font-weight:700;font-family:var(--font-interface)">log n</text><text x="270.0" y="202" text-anchor="middle" dominant-baseline="central" style="fill:var(--arc-text);font-size:13px;font-weight:700;font-family:var(--font-interface)">итого: log n уровней × O(n) = O(n log n)</text></svg>

>[!info] Дополнение: трассировка (разобрано для примера, не с доски)
>Массив $[5, 2, 4, 7, 1, 3, 2, 6]$:
>1. Деление: $[5, 2, 4, 7]\ [1, 3, 2, 6]$ → $[5, 2]\ [4, 7]\ [1, 3]\ [2, 6]$ → одиночные элементы.
>2. Слияние пар: $[2, 5]\ [4, 7]\ [1, 3]\ [2, 6]$.
>3. Слияние четвёрок: $[2, 4, 5, 7]\ [1, 2, 3, 6]$.
>4. Итог: $[1, 2, 2, 3, 4, 5, 6, 7]$. Двойка из левой половины осталась перед двойкой из правой — сработало `<=`.

```viz
sort: merge
data: [5,2,4,7,1,3,2,6]
```

---

## 2. Быстрая сортировка (Quick Sort)

##### <span class="m-alg">Алгоритм 2.1</span> Быстрая сортировка

Тоже «разделяй и властвуй», но вся работа делается **до** рекурсии: процедура `partition` выбирает опорный элемент и переставляет отрезок $arr[p..r]$ так, что слева от опорного стоят элементы $\le$ него, справа — большие. Опорный оказывается на своём окончательном месте $q$, и рекурсивно сортируются только части слева и справа от него. Слияние не нужно.

Порядок шагов:
1. Если $p < r$, разбить отрезок: $q = \text{partition}(arr, p, r)$.
2. Рекурсивно отсортировать $arr[p..q-1]$.
3. Рекурсивно отсортировать $arr[q+1..r]$.

##### <span class="m-alg">Алгоритм 2.2</span> Разбиение (partition, схема Ломуто)

Опорный элемент — последний, $arr[r]$. Счётчик $k$ — сколько элементов $\le$ опорного уже собрано в начале отрезка; они лежат в $arr[p..p+k-1]$.

1. $k = 0$.
2. Пройти $i$ от $p$ до $r - 1$: если $arr[i] \le arr[r]$, обменять $arr[p + k]$ и $arr[i]$ и увеличить $k$.
3. Обменять $arr[p + k]$ и $arr[r]$ — опорный встаёт сразу за всеми меньшими.
4. Вернуть $p + k$ — индекс опорного элемента.

```cpp
#include <vector>
#include <utility>

int partition(std::vector<int>& arr, int p, int r) {
    int k = 0;                              // сколько элементов <= опорного собрано слева
    for (int i = p; i <= r - 1; ++i) {
        if (arr[i] <= arr[r]) {             // arr[r] — опорный элемент
            std::swap(arr[k + p], arr[i]);
            ++k;
        }
    }
    std::swap(arr[k + p], arr[r]);          // опорный встаёт на своё место
    return p + k;
}

void quickSort(std::vector<int>& arr, int p, int r) {
    if (p < r) {
        int q = partition(arr, p, r);
        quickSort(arr, p, q - 1);
        quickSort(arr, q + 1, r);
    }
}
```

>[!example]- Оригинал (псевдокод)
>```text
>sort(arr[], p, r):
>    if p < r:
>        q = partition(arr, p, r)
>        sort(arr, p, q - 1)
>        sort(arr, q + 1, r)
>
>partition(arr, p, r):
>    k = 0
>    for (i = p; i <= r - 1; i++)
>        if arr[i] <= arr[r]
>            swap(arr, k + p, i)
>            k++
>    swap(arr, k + p, r)
>    k++
>    return p + k
>```

>[!example]- Python
>```python
>def partition(arr: list[int], p: int, r: int) -> int:
>    k = 0
>    for i in range(p, r):
>        if arr[i] <= arr[r]:
>            arr[k + p], arr[i] = arr[i], arr[k + p]
>            k += 1
>    arr[k + p], arr[r] = arr[r], arr[k + p]
>    return p + k
>
>def quick_sort(arr: list[int], p: int, r: int) -> None:
>    if p < r:
>        q = partition(arr, p, r)
>        quick_sort(arr, p, q - 1)
>        quick_sort(arr, q + 1, r)
>```

>[!example]- Go
>```go
>package main
>
>func partition(arr []int, p, r int) int {
>    k := 0
>    for i := p; i <= r-1; i++ {
>        if arr[i] <= arr[r] {
>            arr[k+p], arr[i] = arr[i], arr[k+p]
>            k++
>        }
>    }
>    arr[k+p], arr[r] = arr[r], arr[k+p]
>    return p + k
>}
>
>func quickSort(arr []int, p, r int) {
>    if p < r {
>        q := partition(arr, p, r)
>        quickSort(arr, p, q-1)
>        quickSort(arr, q+1, r)
>    }
>}
>```

Время: худшее $O(n^2)$, среднее $O(n \log n)$, лучшее $O(n \log n)$; Память: $O(\log n)$ в среднем на стек рекурсии; Устойчивость: нет; In-place: да.

##### <span class="m-note">Замечание 2.1</span> Лишний `k++` в конце partition

В псевдокоде с доски после финального обмена стоит `k++`, а затем `return p + k`. Опорный элемент к этому моменту лежит на позиции $p + k$ (до увеличения), поэтому с `k++` функция вернёт индекс **следующего** элемента: опорный попадёт в левый рекурсивный вызов, а элемент за ним не будет отсортирован. В коде выше `k++` после обмена убран.

⚠️ Проверить: сверить с записью преподавателя.

>[!info] Дополнение: оценки быстрой сортировки (Кормен и др., «Алгоритмы: построение и анализ», гл. 7)
>- **Лучший и средний случай** $O(n \log n)$: опорный делит отрезок примерно пополам — как у слияния, $\log n$ уровней по $O(n)$.
>- **Худший случай** $O(n^2)$: опорный каждый раз оказывается минимумом или максимумом — например, уже отсортированный массив при опорном $arr[r]$. Тогда отрезок уменьшается всего на один элемент: $n + (n-1) + \dots + 1$.
>- **Защита от худшего случая:** случайный опорный элемент или медиана из трёх.
>- **Память:** глубина рекурсии $O(\log n)$ в среднем и $O(n)$ в худшем случае.

>[!info] Дополнение: трассировка partition (разобрано для примера, не с доски)
>$A = [2, 8, 7, 1, 3, 5, 6, 4]$, $p = 0$, $r = 7$, опорный $4$:
>1. $i = 0$: $2 \le 4$ → обмен $A[0] \leftrightarrow A[0]$, $k = 1$.
>2. $i = 1, 2$: $8, 7 > 4$ — пропуск.
>3. $i = 3$: $1 \le 4$ → обмен $A[1] \leftrightarrow A[3]$: $[2, 1, 7, 8, 3, 5, 6, 4]$, $k = 2$.
>4. $i = 4$: $3 \le 4$ → обмен $A[2] \leftrightarrow A[4]$: $[2, 1, 3, 8, 7, 5, 6, 4]$, $k = 3$.
>5. $i = 5, 6$: $5, 6 > 4$ — пропуск.
>6. Финальный обмен $A[3] \leftrightarrow A[7]$: $[2, 1, 3, 4, 7, 5, 6, 8]$, возврат $q = 3$.
>
>Слева от $4$ — $[2, 1, 3]$, справа — $[7, 5, 6, 8]$; дальше они сортируются рекурсивно.

```viz
sort: quick
data: [2,8,7,1,3,5,6,4]
```

---

## 3. Timsort

##### <span class="m-def">Определение 3.1</span> Timsort и run

**Timsort** — гибридная устойчивая сортировка, которая сочетает сортировку вставками и сортировку слиянием и подстраивается под уже существующий порядок в данных. Придумал Тим Петерс в 2002 году для Python; используется в Java (сортировка объектов), Android, V8 (JavaScript), Swift.

**Run** (серия) — участок массива, который уже упорядочен: **неубывающий** ($a_0 \le a_1 \le a_2 \le \dots$) или **строго убывающий** ($a_0 > a_1 > a_2 > \dots$). Реальные данные редко бывают полностью случайными — в них много готовых упорядоченных кусков, и Timsort их использует вместо того, чтобы сортировать заново.

Идея в одной фразе: разбить массив на run длиной не меньше **minrun**, короткие куски досортировать вставками, затем сливать run попарно так, чтобы слияния были сбалансированными.

##### <span class="m-alg">Алгоритм 3.1</span> Общая схема Timsort

1. Вычислить $\text{minrun}$ по длине массива $n$ (Алгоритм 3.2). Если $n < 64$, весь массив сортируется бинарными вставками, и на этом всё.
2. Идти по массиву слева направо и выделять run:
   1. найти очередной естественный run; строго убывающий — развернуть (Алгоритм 3.3);
   2. если run короче $\text{minrun}$, добить его следующими элементами до длины $\text{minrun}$ бинарными вставками.
3. Положить run в **стек run** (хранятся начало и длина) и, пока нарушены правила стека, сливать соседние run (Алгоритм 3.4).
4. Когда массив кончился, слить все оставшиеся в стеке run сверху вниз.

Слияние двух соседних run — Алгоритм 3.5, ускорение слияния режимом галопа — Алгоритм 3.6.

Время: худшее $O(n \log n)$, среднее $O(n \log n)$, лучшее $O(n)$ (уже отсортированный массив — один run и $n - 1$ сравнение); Память: $O(n)$; Устойчивость: да; In-place: нет.

##### <span class="m-alg">Алгоритм 3.2</span> Вычисление minrun

$\text{minrun}$ выбирается из диапазона $[32, 64]$ так, чтобы $n / \text{minrun}$ было **равно степени двойки или чуть меньше** неё: тогда run сливаются парами одинаковой длины, как в идеальном дереве сортировки слиянием (Утверждение 1.1). Если run окажется на один больше степени двойки, в конце придётся сливать огромный кусок с крошечным — это неэффективно.

Правило: взять **6 старших бит** числа $n$ и прибавить $1$, если среди остальных (отброшенных) бит есть хотя бы одна единица.

1. $r = 0$.
2. Пока $n \ge 64$: $r = r \lor (n \bmod 2)$, $n = \lfloor n / 2 \rfloor$.
3. Вернуть $n + r$.

```cpp
int minRunLength(int n) {
    int r = 0;              // станет 1, если среди отброшенных младших бит была единица
    while (n >= 64) {
        r |= n & 1;
        n >>= 1;
    }
    return n + r;
}
```

>[!example]- Python
>```python
>def min_run_length(n: int) -> int:
>    r = 0
>    while n >= 64:
>        r |= n & 1
>        n >>= 1
>    return n + r
>```

>[!example]- Go
>```go
>package main
>
>func minRunLength(n int) int {
>    r := 0
>    for n >= 64 {
>        r |= n & 1
>        n >>= 1
>    }
>    return n + r
>}
>```

##### <span class="m-ex">Пример 3.1</span> Подсчёт minrun

>[!tip] Условие
>Найти $\text{minrun}$ для $n = 1000$, $n = 64$, $n = 65$, $n = 63$.

1. $n = 1000 = 1111101000_2$. Старшие 6 бит — $111110_2 = 62$, отброшенные $1000_2 \ne 0$ $\implies$ $\text{minrun} = 63$. Получится $\lceil 1000 / 63 \rceil = 16 = 2^4$ run.
2. $n = 64 = 1000000_2$: старшие 6 бит $100000_2 = 32$, отброшенный бит $0$ $\implies$ $\text{minrun} = 32$, ровно $2$ run.
3. $n = 65 = 1000001_2$: $32$ и отброшенная $1$ $\implies$ $\text{minrun} = 33$: $2$ run ($33 + 32$), а не $3$.
4. $n = 63 < 64$ $\implies$ $\text{minrun} = 63$ — весь массив сортируется вставками.

**Ответ:** $63$, $32$, $33$, $63$.

```viz
sort: minrun
n: 1000
```

##### <span class="m-alg">Алгоритм 3.3</span> Поиск run и добивание до minrun

1. Сравнить два первых элемента от текущей позиции $lo$:
   - если $a[lo+1] < a[lo]$ — run **строго убывающий**: идти дальше, пока $a[i] < a[i-1]$, затем развернуть найденный участок;
   - иначе run **неубывающий**: идти дальше, пока $a[i] \ge a[i-1]$.
2. Если длина run меньше $\text{minrun}$ — взять столько следующих элементов, чтобы стало $\text{minrun}$ (или до конца массива), и вставить каждый на своё место **бинарной сортировкой вставками** (ЛЕК03, Замечание 5.1). Первые элементы уже упорядочены, поэтому вставки начинаются сразу с конца run.

Убывающий run должен быть именно **строго** убывающим: разворот участка $[3, 2_a, 2_b, 1]$ дал бы $[1, 2_b, 2_a, 3]$ — равные элементы поменялись бы местами, и сортировка потеряла бы устойчивость.

Бинарные вставки выбраны потому, что на коротком участке (не больше 64 элементов) сдвиги дешёвые, а сравнений благодаря бинарному поиску всего $O(\log \text{minrun})$ на элемент.

```cpp
#include <vector>
#include <algorithm>

// длина run, начинающегося с lo (hi — позиция за концом массива);
// строго убывающий run разворачивается
int countRunAndMakeAscending(std::vector<int>& a, int lo, int hi) {
    int runHi = lo + 1;
    if (runHi == hi) return 1;
    if (a[runHi++] < a[lo]) {                           // строго убывает
        while (runHi < hi && a[runHi] < a[runHi - 1]) ++runHi;
        std::reverse(a.begin() + lo, a.begin() + runHi);
    } else {                                            // не убывает
        while (runHi < hi && a[runHi] >= a[runHi - 1]) ++runHi;
    }
    return runHi - lo;
}
```

>[!example]- Python
>```python
>def count_run_and_make_ascending(a: list[int], lo: int, hi: int) -> int:
>    run_hi = lo + 1
>    if run_hi == hi:
>        return 1
>    if a[run_hi] < a[lo]:
>        run_hi += 1
>        while run_hi < hi and a[run_hi] < a[run_hi - 1]:
>            run_hi += 1
>        a[lo:run_hi] = a[lo:run_hi][::-1]
>    else:
>        run_hi += 1
>        while run_hi < hi and a[run_hi] >= a[run_hi - 1]:
>            run_hi += 1
>    return run_hi - lo
>```

>[!example]- Go
>```go
>package main
>
>func countRunAndMakeAscending(a []int, lo, hi int) int {
>    runHi := lo + 1
>    if runHi == hi {
>        return 1
>    }
>    if a[runHi] < a[lo] {
>        runHi++
>        for runHi < hi && a[runHi] < a[runHi-1] {
>            runHi++
>        }
>        for i, j := lo, runHi-1; i < j; i, j = i+1, j-1 {
>            a[i], a[j] = a[j], a[i]
>        }
>    } else {
>        runHi++
>        for runHi < hi && a[runHi] >= a[runHi-1] {
>            runHi++
>        }
>    }
>    return runHi - lo
>}
>```

```viz
sort: runs
data: [12,15,18,21,24,25,6,5,8,4,11,10,9,7,4,2]
minrun: 4
```

##### <span class="m-alg">Алгоритм 3.4</span> Стек run и правила слияния

Готовые run кладутся в стек. Пусть $X$ — длина верхнего run, $Y$ — под ним, $Z$ — третьего сверху. После каждого добавления должны выполняться два правила:

$$
Z > Y + X, \qquad Y > X
$$

Если правило нарушено, $Y$ сливается с меньшим из соседей $X$ и $Z$, и правила проверяются снова, пока не выполнятся.

Сливаются всегда только **соседние** run — иначе равные элементы из разных run перепутались бы, и сортировка потеряла бы устойчивость.

Правила дают две вещи:
- длины run в стеке растут снизу вверх быстрее чисел Фибоначчи, поэтому в стеке не больше $O(\log n)$ run;
- сливаются куски близкой длины — слияния сбалансированные, как в обычной сортировке слиянием.

##### <span class="m-ex">Пример 3.2</span> Работа стека run

>[!tip] Условие
>Массив разбился на run длиной $64, 64, 64, 64$. Показать, как меняется стек (вершина справа).

1. Добавили $64$: стек $[64]$.
2. Добавили $64$: $[64, 64]$ — нарушено $Y > X$ ($64 > 64$ неверно) $\implies$ слияние: $[128]$.
3. Добавили $64$: $[128, 64]$ — $128 > 64$, правила выполнены.
4. Добавили $64$: $[128, 64, 64]$ — нарушено $Z > Y + X$ ($128 > 128$ неверно) $\implies$ $Y$ сливается с меньшим соседом $X$: $[128, 128]$ — нарушено $Y > X$ $\implies$ $[256]$.

**Ответ:** все слияния прошли между run одинаковой длины ($64 + 64$, $128 + 128$) — как в идеальном дереве слияния.

```viz
sort: stack
data: [10,16,30,12,64,8]
```

##### <span class="m-alg">Алгоритм 3.5</span> Слияние двух соседних run

Пусть сливаются соседние run $A$ (левый) и $B$ (правый).

1. **Обрезка концов.** Бинарным (галопирующим) поиском найти, куда в $A$ встаёт $B[0]$: все элементы $A$ левее этого места уже стоят на своих окончательных позициях — их из слияния исключаем. Так же найти, куда в $B$ встаёт последний элемент $A$: элементы $B$ правее уже на месте.
2. **Копирование меньшего run.** Во временный массив копируется только **меньший** из оставшихся кусков — дополнительная память $\min(|A|, |B|)$, а не $|A| + |B|$, как в `merge` из Алгоритма 1.2.
3. **Слияние:**
   - $|A| \le |B|$ — $A$ копируется во временный массив, слияние идёт **слева направо** на освободившееся место (`merge_lo`);
   - $|A| > |B|$ — копируется $B$, слияние идёт **справа налево** с конца (`merge_hi`).
4. При равенстве элементов первым берётся элемент из левого run $A$ — это сохраняет устойчивость.

Обычное слияние сравнивает элементы по одному. Если один run «выигрывает» много раз подряд, включается режим галопа.

```viz
sort: tsmerge
data: [1,2,3,12,13,14,4,5,6,7,8,9,10,11,15]
split: 6
gallop: 3
```

```viz
sort: tsmerge
data: [1,5,6,7,8,9,10,11,12,2,3,4,13]
split: 9
gallop: 3
```

##### <span class="m-alg">Алгоритм 3.6</span> Режим галопа (galloping)

1. Во время слияния считать, сколько раз подряд элемент взят из одного и того же run. Порог — $\text{MIN\_GALLOP} = 7$.
2. Если счётчик дошёл до порога — включается **галоп**: вместо поэлементных сравнений ищется сразу, сколько элементов одного run меньше текущего элемента другого, и весь этот кусок переносится за раз.
3. Поиск — **экспоненциальный**: ключ сравнивается с элементами на позициях $0, 1, 3, 7, 15, \dots, 2^k - 1$, пока не найдётся $k$ такое, что $a[2^{k-1} - 1] < \text{key} \le a[2^k - 1]$. Затем внутри этого промежутка из $2^{k-1} - 1$ элементов — обычный бинарный поиск, ещё $k - 1$ сравнение.
4. Пока галоп переносит большие куски, он продолжается, а порог `min_gallop` уменьшается — вернуться в галоп становится проще. Если галоп перестал окупаться (переносятся куски меньше 7 элементов), алгоритм возвращается к обычному слиянию, а порог увеличивается на $1$.
5. Для устойчивости есть два варианта поиска: `gallop_left` возвращает позицию **перед** самым левым равным элементом, `gallop_right` — **после** самого правого. Элемент из правого run ищется в левом через `gallop_right`, элемент из левого run в правом — через `gallop_left`, чтобы равные из $A$ оставались перед равными из $B$.

На случайных данных порог быстро растёт и галоп почти не включается — работает обычное слияние. На данных с длинными «перемешанными блоками» галоп экономит основную часть сравнений.

```cpp
#include <vector>
#include <algorithm>

// позиция в a[lo..hi), куда встаёт key после всех равных ему (как upper_bound)
int gallopRight(int key, const std::vector<int>& a, int lo, int hi) {
    int len = hi - lo;
    if (len == 0 || a[lo] > key) return lo;
    int last = 0, ofs = 1;                              // a[lo + last] <= key уже известно
    while (ofs < len && a[lo + ofs] <= key) {           // смещения 1, 3, 7, 15, ...
        last = ofs;
        ofs = 2 * ofs + 1;
    }
    if (ofs > len) ofs = len;
    // ответ в (lo + last, lo + ofs] — обычный бинарный поиск
    return int(std::upper_bound(a.begin() + lo + last + 1, a.begin() + lo + ofs, key) - a.begin());
}
```

>[!example]- Python
>```python
>from bisect import bisect_right
>
>def gallop_right(key: int, a: list[int], lo: int, hi: int) -> int:
>    length = hi - lo
>    if length == 0 or a[lo] > key:
>        return lo
>    last, ofs = 0, 1
>    while ofs < length and a[lo + ofs] <= key:
>        last = ofs
>        ofs = 2 * ofs + 1
>    ofs = min(ofs, length)
>    return bisect_right(a, key, lo + last + 1, lo + ofs)
>```

>[!example]- Go
>```go
>package main
>
>import "sort"
>
>func gallopRight(key int, a []int, lo, hi int) int {
>    length := hi - lo
>    if length == 0 || a[lo] > key {
>        return lo
>    }
>    last, ofs := 0, 1
>    for ofs < length && a[lo+ofs] <= key {
>        last = ofs
>        ofs = 2*ofs + 1
>    }
>    if ofs > length {
>        ofs = length
>    }
>    from := lo + last + 1
>    return from + sort.Search(lo+ofs-from, func(i int) bool { return a[from+i] > key })
>}
>```

`gallop_left` — то же самое с заменой `<=` на `<` (и `upper_bound` на `lower_bound`).

##### <span class="m-ex">Пример 3.3</span> Галоп против поэлементного слияния

>[!tip] Условие
>Левый run $A = [1, 3, 5, \dots, 99]$ (50 нечётных чисел), из правого run пришёл элемент $50$. Сколько сравнений нужно, чтобы найти его место в $A$?

1. Поэлементно: $50$ сравнивается с $1, 3, 5, \dots, 51$ — $26$ сравнений.
2. Галоп: проверяем $A[0] = 1$, $A[1] = 3$, $A[3] = 7$, $A[7] = 15$, $A[15] = 31$ — всё $\le 50$; $A[31] = 63 > 50$ — $6$ сравнений.
3. Место в промежутке $A[16..30]$ из 15 элементов ($A[31]$ уже известен как больший) — бинарный поиск, $4$ сравнения: позиция $25$ ($A[24] = 49 \le 50 < A[25] = 51$).
4. Итого $10$ сравнений, и все $25$ элементов $A[0..24]$ переносятся в результат одним копированием.

**Ответ:** $10$ сравнений вместо $26$; чем длиннее выигрышная серия, тем больше выгода — $O(\log k)$ вместо $O(k)$.

```viz
sort: gallop
data: [1,3,5,7,9,11,13,15,17,19,21,23,25,27,29,31,33,35,37,39,41,43,45,47,49,51,53,55,57,59,61,63]
key: 50
```

##### <span class="m-note">Замечание 3.1</span> Ошибка в правилах стека и современный Python

- В 2015 году при формальной проверке Timsort (de Gouw и др.) выяснилось, что проверки только трёх верхних run недостаточно: после слияния правило могло нарушиться глубже в стеке, и на специально построенных массивах в Java переполнялся заранее выделенный стек run. Исправление — проверять правила для **четырёх** верхних run (или увеличить стек). В своей реализации проще всего после каждого слияния проверять правила заново, пока они не выполнятся для всего стека.
- В Python 3.11 правила слияния заменили на **powersort** (Munro, Wild) — более точную стратегию выбора, какие run сливать. Основа — run, minrun, бинарные вставки, слияние с галопом — осталась прежней.

##### <span class="m-alg">Алгоритм 3.7</span> Полная реализация Timsort

Классический Timsort целиком — сборка всех механизмов раздела:

| Функция | Что делает | Где разобрано |
|---|---|---|
| `run` | главный цикл: run → стек → слияния | Алгоритм 3.1 |
| `minRunLength` | 6 старших бит длины $+1$ | Алгоритм 3.2 |
| `countRunAndMakeAscending`, `binaryInsertionSort` | поиск run, разворот, добивание до minrun | Алгоритм 3.3 |
| `mergeCollapse`, `mergeForceCollapse` | правила стека (с проверкой четырёх run) и финальное слияние | Алгоритм 3.4, Замечание 3.1 |
| `mergeAt`, `mergeLo`, `mergeHi` | обрезка концов, копирование меньшего run, слияние | Алгоритм 3.5 |
| `gallopLeft`, `gallopRight` + цикл галопа | экспоненциальный поиск и подстройка `minGallop` | Алгоритм 3.6 |

Упрощение по сравнению с Java и CPython: галоп всегда ищет от начала участка. В оригинале поиск в `merge_hi` начинается с конца участка (через «подсказку» `hint`) — результат тот же, на некоторых данных чуть быстрее.

```viz
sort: timsort
data: [12,15,18,21,24,25,6,5,8,4,11,10,9,7,4,2]
minrun: 4
gallop: 3
```

```cpp
#include <vector>
#include <algorithm>
#include <iostream>

class TimSort {
public:
    static void sort(std::vector<int>& arr) {
        TimSort ts(arr);
        ts.run();
    }

private:
    static const int MIN_MERGE = 64;    // массивы короче — только бинарные вставки
    static const int MIN_GALLOP = 7;    // начальный порог включения галопа

    std::vector<int>& a;
    int minGallop = MIN_GALLOP;         // текущий порог, подстраивается по ходу
    std::vector<int> runBase, runLen;   // стек run: начало и длина
    std::vector<int> tmp;               // временный массив для слияния

    explicit TimSort(std::vector<int>& arr) : a(arr) {}

    // ── главный цикл (Алгоритм 3.1) ──────────────────────────────────────
    void run() {
        int n = int(a.size());
        if (n < 2) return;
        if (n < MIN_MERGE) {
            int initRun = countRunAndMakeAscending(0, n);
            binaryInsertionSort(0, n, initRun);
            return;
        }
        int minRun = minRunLength(n);
        int lo = 0, remaining = n;
        while (remaining > 0) {
            int len = countRunAndMakeAscending(lo, lo + remaining);
            if (len < minRun) {                          // добить run до minrun
                int force = std::min(remaining, minRun);
                binaryInsertionSort(lo, lo + force, lo + len);
                len = force;
            }
            runBase.push_back(lo);
            runLen.push_back(len);
            mergeCollapse();
            lo += len;
            remaining -= len;
        }
        mergeForceCollapse();
    }

    // ── minrun (Алгоритм 3.2) ────────────────────────────────────────────
    static int minRunLength(int n) {
        int r = 0;
        while (n >= MIN_MERGE) {
            r |= n & 1;
            n >>= 1;
        }
        return n + r;
    }

    // ── поиск run (Алгоритм 3.3) ─────────────────────────────────────────
    int countRunAndMakeAscending(int lo, int hi) {
        int runHi = lo + 1;
        if (runHi == hi) return 1;
        if (a[runHi++] < a[lo]) {                        // строго убывает — развернуть
            while (runHi < hi && a[runHi] < a[runHi - 1]) ++runHi;
            std::reverse(a.begin() + lo, a.begin() + runHi);
        } else {                                         // не убывает
            while (runHi < hi && a[runHi - 1] <= a[runHi]) ++runHi;
        }
        return runHi - lo;
    }

    // a[lo..start) уже отсортирован; вставляем a[start..hi) бинарным поиском
    void binaryInsertionSort(int lo, int hi, int start) {
        for (int i = start; i < hi; ++i) {
            int pivot = a[i];
            int pos = int(std::upper_bound(a.begin() + lo, a.begin() + i, pivot) - a.begin());  // после равных
            std::move_backward(a.begin() + pos, a.begin() + i, a.begin() + i + 1);
            a[pos] = pivot;
        }
    }

    // ── галоп (Алгоритм 3.6): поиск в arr[0..len) ───────────────────────
    // сколько элементов arr строго меньше key
    static int gallopLeft(int key, const int* arr, int len) {
        if (len == 0 || !(arr[0] < key)) return 0;
        int last = 0, ofs = 1;
        while (ofs < len && arr[ofs] < key) {            // смещения 1, 3, 7, 15, ...
            last = ofs;
            ofs = 2 * ofs + 1;
        }
        if (ofs > len) ofs = len;
        return int(std::lower_bound(arr + last + 1, arr + ofs, key) - arr);
    }
    // сколько элементов arr меньше или равны key
    static int gallopRight(int key, const int* arr, int len) {
        if (len == 0 || key < arr[0]) return 0;
        int last = 0, ofs = 1;
        while (ofs < len && arr[ofs] <= key) {
            last = ofs;
            ofs = 2 * ofs + 1;
        }
        if (ofs > len) ofs = len;
        return int(std::upper_bound(arr + last + 1, arr + ofs, key) - arr);
    }

    // ── правила стека (Алгоритм 3.4, с исправлением 2015 года) ───────────
    // top = X, под ним Y, затем Z, затем W: нужно Z > Y + X, W > Z + Y, Y > X
    void mergeCollapse() {
        while (runLen.size() > 1) {
            int n = int(runLen.size()) - 2;              // n — это Y, n + 1 — X
            if ((n > 0 && runLen[n - 1] <= runLen[n] + runLen[n + 1]) ||
                (n > 1 && runLen[n - 2] <= runLen[n - 1] + runLen[n])) {
                if (runLen[n - 1] < runLen[n + 1]) --n;  // Y сливается с меньшим из Z и X
                mergeAt(n);
            } else if (runLen[n] <= runLen[n + 1]) {
                mergeAt(n);
            } else {
                break;
            }
        }
    }
    // в конце — слить всё, что осталось в стеке
    void mergeForceCollapse() {
        while (runLen.size() > 1) {
            int n = int(runLen.size()) - 2;
            if (n > 0 && runLen[n - 1] < runLen[n + 1]) --n;
            mergeAt(n);
        }
    }

    // ── слияние run i и i + 1 (Алгоритм 3.5) ─────────────────────────────
    void mergeAt(int i) {
        int base1 = runBase[i], len1 = runLen[i];
        int base2 = runBase[i + 1], len2 = runLen[i + 1];
        runLen[i] = len1 + len2;
        runBase.erase(runBase.begin() + i + 1);
        runLen.erase(runLen.begin() + i + 1);

        // обрезка: начало run1, которое меньше или равно a[base2], уже на месте
        int k = gallopRight(a[base2], &a[base1], len1);
        base1 += k;
        len1 -= k;
        if (len1 == 0) return;
        // конец run2, который не меньше последнего элемента run1, уже на месте
        len2 = gallopLeft(a[base1 + len1 - 1], &a[base2], len2);
        if (len2 == 0) return;

        if (len1 <= len2) mergeLo(base1, len1, base2, len2);
        else              mergeHi(base1, len1, base2, len2);
    }

    // run1 короче: копируем его в tmp и сливаем слева направо
    void mergeLo(int base1, int len1, int base2, int len2) {
        tmp.assign(a.begin() + base1, a.begin() + base1 + len1);
        int i = 0, j = base2, d = base1, end2 = base2 + len2;
        while (i < len1 && j < end2) {
            int winA = 0, winB = 0;
            // обычное слияние, пока один run не выиграет minGallop раз подряд
            while (i < len1 && j < end2 && winA < minGallop && winB < minGallop) {
                if (a[j] < tmp[i]) { a[d++] = a[j++]; ++winB; winA = 0; }   // при равенстве — из run1
                else               { a[d++] = tmp[i++]; ++winA; winB = 0; }
            }
            if (i >= len1 || j >= end2) break;
            // режим галопа
            int k1 = 0, k2 = 0;
            do {
                k1 = gallopRight(a[j], &tmp[i], len1 - i);          // элементы run1 <= a[j]
                std::copy(tmp.begin() + i, tmp.begin() + i + k1, a.begin() + d);
                d += k1; i += k1;
                if (i >= len1) break;
                a[d++] = a[j++];                                    // a[j] < tmp[i]
                if (j >= end2) break;
                k2 = gallopLeft(tmp[i], &a[j], end2 - j);           // элементы run2 < tmp[i]
                std::copy(a.begin() + j, a.begin() + j + k2, a.begin() + d);
                d += k2; j += k2;
                if (j >= end2) break;
                a[d++] = tmp[i++];                                  // tmp[i] <= a[j]
                if (i >= len1) break;
                if (minGallop > 1) --minGallop;                     // галоп окупается — порог ниже
            } while (k1 >= MIN_GALLOP || k2 >= MIN_GALLOP);
            if (i >= len1 || j >= end2) break;
            minGallop += 2;                                         // перестал окупаться — порог выше
        }
        std::copy(tmp.begin() + i, tmp.end(), a.begin() + d);      // остаток run1; остаток run2 уже на месте
    }

    // run2 короче: копируем его в tmp и сливаем справа налево
    void mergeHi(int base1, int len1, int base2, int len2) {
        tmp.assign(a.begin() + base2, a.begin() + base2 + len2);
        int i = base1 + len1 - 1, j = len2 - 1, d = base2 + len2 - 1;
        while (i >= base1 && j >= 0) {
            int winA = 0, winB = 0;
            while (i >= base1 && j >= 0 && winA < minGallop && winB < minGallop) {
                if (tmp[j] < a[i]) { a[d--] = a[i--]; ++winA; winB = 0; }   // при равенстве — из run2
                else               { a[d--] = tmp[j--]; ++winB; winA = 0; }
            }
            if (i < base1 || j < 0) break;
            int k1 = 0, k2 = 0;
            do {
                int lenA = i - base1 + 1;
                k1 = lenA - gallopRight(tmp[j], &a[base1], lenA);   // элементы run1 > tmp[j]
                std::copy_backward(a.begin() + i - k1 + 1, a.begin() + i + 1, a.begin() + d + 1);
                d -= k1; i -= k1;
                if (i < base1) break;
                a[d--] = tmp[j--];                                  // tmp[j] >= a[i]
                if (j < 0) break;
                k2 = (j + 1) - gallopLeft(a[i], &tmp[0], j + 1);    // элементы run2 >= a[i]
                std::copy(tmp.begin() + j - k2 + 1, tmp.begin() + j + 1, a.begin() + d - k2 + 1);
                d -= k2; j -= k2;
                if (j < 0) break;
                a[d--] = a[i--];                                    // a[i] > tmp[j]
                if (i < base1) break;
                if (minGallop > 1) --minGallop;
            } while (k1 >= MIN_GALLOP || k2 >= MIN_GALLOP);
            if (i < base1 || j < 0) break;
            minGallop += 2;
        }
        std::copy(tmp.begin(), tmp.begin() + j + 1, a.begin() + base1);  // остаток run2; остаток run1 уже на месте
    }
};

int main() {
    std::vector<int> v = {5, 2, 9, 1, 5, 6, 3, 8, 7, 4};
    TimSort::sort(v);
    for (int x : v) std::cout << x << ' ';
    std::cout << std::endl;
}
```

>[!example]- Python
>```python
>from bisect import bisect_left, bisect_right
>
>MIN_MERGE = 64
>MIN_GALLOP = 7
>
>
>def min_run_length(n: int) -> int:
>    r = 0
>    while n >= MIN_MERGE:
>        r |= n & 1
>        n >>= 1
>    return n + r
>
>
>def gallop_left(key, arr, lo: int, hi: int) -> int:
>    """Позиция первого элемента >= key в arr[lo:hi]."""
>    length = hi - lo
>    if length == 0 or not arr[lo] < key:
>        return lo
>    last, ofs = 0, 1
>    while ofs < length and arr[lo + ofs] < key:
>        last, ofs = ofs, 2 * ofs + 1
>    return bisect_left(arr, key, lo + last + 1, lo + min(ofs, length))
>
>
>def gallop_right(key, arr, lo: int, hi: int) -> int:
>    """Позиция первого элемента > key в arr[lo:hi]."""
>    length = hi - lo
>    if length == 0 or key < arr[lo]:
>        return lo
>    last, ofs = 0, 1
>    while ofs < length and arr[lo + ofs] <= key:
>        last, ofs = ofs, 2 * ofs + 1
>    return bisect_right(arr, key, lo + last + 1, lo + min(ofs, length))
>
>
>class TimSort:
>    def __init__(self, a: list):
>        self.a = a
>        self.min_gallop = MIN_GALLOP
>        self.run_base: list[int] = []
>        self.run_len: list[int] = []
>
>    def sort(self) -> None:
>        a, n = self.a, len(self.a)
>        if n < 2:
>            return
>        if n < MIN_MERGE:
>            self.binary_insertion_sort(0, n, self.count_run_and_make_ascending(0, n))
>            return
>        min_run = min_run_length(n)
>        lo, remaining = 0, n
>        while remaining > 0:
>            length = self.count_run_and_make_ascending(lo, lo + remaining)
>            if length < min_run:
>                force = min(remaining, min_run)
>                self.binary_insertion_sort(lo, lo + force, lo + length)
>                length = force
>            self.run_base.append(lo)
>            self.run_len.append(length)
>            self.merge_collapse()
>            lo += length
>            remaining -= length
>        self.merge_force_collapse()
>
>    def count_run_and_make_ascending(self, lo: int, hi: int) -> int:
>        a = self.a
>        run_hi = lo + 1
>        if run_hi == hi:
>            return 1
>        if a[run_hi] < a[lo]:
>            run_hi += 1
>            while run_hi < hi and a[run_hi] < a[run_hi - 1]:
>                run_hi += 1
>            a[lo:run_hi] = a[lo:run_hi][::-1]
>        else:
>            run_hi += 1
>            while run_hi < hi and a[run_hi - 1] <= a[run_hi]:
>                run_hi += 1
>        return run_hi - lo
>
>    def binary_insertion_sort(self, lo: int, hi: int, start: int) -> None:
>        a = self.a
>        for i in range(start, hi):
>            pivot = a[i]
>            pos = bisect_right(a, pivot, lo, i)
>            a[pos + 1:i + 1] = a[pos:i]
>            a[pos] = pivot
>
>    def merge_collapse(self) -> None:
>        rl = self.run_len
>        while len(rl) > 1:
>            n = len(rl) - 2
>            if (n > 0 and rl[n - 1] <= rl[n] + rl[n + 1]) or (n > 1 and rl[n - 2] <= rl[n - 1] + rl[n]):
>                if rl[n - 1] < rl[n + 1]:
>                    n -= 1
>                self.merge_at(n)
>            elif rl[n] <= rl[n + 1]:
>                self.merge_at(n)
>            else:
>                break
>
>    def merge_force_collapse(self) -> None:
>        rl = self.run_len
>        while len(rl) > 1:
>            n = len(rl) - 2
>            if n > 0 and rl[n - 1] < rl[n + 1]:
>                n -= 1
>            self.merge_at(n)
>
>    def merge_at(self, i: int) -> None:
>        a = self.a
>        base1, len1 = self.run_base[i], self.run_len[i]
>        base2, len2 = self.run_base[i + 1], self.run_len[i + 1]
>        self.run_len[i] = len1 + len2
>        del self.run_base[i + 1], self.run_len[i + 1]
>        k = gallop_right(a[base2], a, base1, base1 + len1) - base1
>        base1 += k
>        len1 -= k
>        if len1 == 0:
>            return
>        len2 = gallop_left(a[base1 + len1 - 1], a, base2, base2 + len2) - base2
>        if len2 == 0:
>            return
>        if len1 <= len2:
>            self.merge_lo(base1, len1, base2, len2)
>        else:
>            self.merge_hi(base1, len1, base2, len2)
>
>    def merge_lo(self, base1: int, len1: int, base2: int, len2: int) -> None:
>        a = self.a
>        tmp = a[base1:base1 + len1]
>        i, j, d, end2 = 0, base2, base1, base2 + len2
>        while i < len1 and j < end2:
>            win_a = win_b = 0
>            while i < len1 and j < end2 and win_a < self.min_gallop and win_b < self.min_gallop:
>                if a[j] < tmp[i]:
>                    a[d] = a[j]; d += 1; j += 1; win_b += 1; win_a = 0
>                else:
>                    a[d] = tmp[i]; d += 1; i += 1; win_a += 1; win_b = 0
>            if i >= len1 or j >= end2:
>                break
>            while True:
>                k1 = gallop_right(a[j], tmp, i, len1) - i
>                a[d:d + k1] = tmp[i:i + k1]; d += k1; i += k1
>                if i >= len1:
>                    break
>                a[d] = a[j]; d += 1; j += 1
>                if j >= end2:
>                    break
>                k2 = gallop_left(tmp[i], a, j, end2) - j
>                a[d:d + k2] = a[j:j + k2]; d += k2; j += k2
>                if j >= end2:
>                    break
>                a[d] = tmp[i]; d += 1; i += 1
>                if i >= len1:
>                    break
>                if self.min_gallop > 1:
>                    self.min_gallop -= 1
>                if k1 < MIN_GALLOP and k2 < MIN_GALLOP:
>                    break
>            if i >= len1 or j >= end2:
>                break
>            self.min_gallop += 2
>        a[d:d + len1 - i] = tmp[i:]
>
>    def merge_hi(self, base1: int, len1: int, base2: int, len2: int) -> None:
>        a = self.a
>        tmp = a[base2:base2 + len2]
>        i, j, d = base1 + len1 - 1, len2 - 1, base2 + len2 - 1
>        while i >= base1 and j >= 0:
>            win_a = win_b = 0
>            while i >= base1 and j >= 0 and win_a < self.min_gallop and win_b < self.min_gallop:
>                if tmp[j] < a[i]:
>                    a[d] = a[i]; d -= 1; i -= 1; win_a += 1; win_b = 0
>                else:
>                    a[d] = tmp[j]; d -= 1; j -= 1; win_b += 1; win_a = 0
>            if i < base1 or j < 0:
>                break
>            while True:
>                k1 = (i + 1) - gallop_right(tmp[j], a, base1, i + 1)
>                a[d - k1 + 1:d + 1] = a[i - k1 + 1:i + 1]; d -= k1; i -= k1
>                if i < base1:
>                    break
>                a[d] = tmp[j]; d -= 1; j -= 1
>                if j < 0:
>                    break
>                k2 = (j + 1) - gallop_left(a[i], tmp, 0, j + 1)
>                a[d - k2 + 1:d + 1] = tmp[j - k2 + 1:j + 1]; d -= k2; j -= k2
>                if j < 0:
>                    break
>                a[d] = a[i]; d -= 1; i -= 1
>                if i < base1:
>                    break
>                if self.min_gallop > 1:
>                    self.min_gallop -= 1
>                if k1 < MIN_GALLOP and k2 < MIN_GALLOP:
>                    break
>            if i < base1 or j < 0:
>                break
>            self.min_gallop += 2
>        a[base1:base1 + j + 1] = tmp[:j + 1]
>
>
>def timsort(a: list) -> None:
>    TimSort(a).sort()
>```

>[!example]- Go
>```go
>package main
>
>import (
>    "fmt"
>    "sort"
>)
>
>const (
>    minMerge      = 64
>    initialGallop = 7
>)
>
>type timSort struct {
>    a         []int
>    minGallop int
>    runBase   []int
>    runLen    []int
>    tmp       []int
>}
>
>func TimSort(a []int) {
>    t := &timSort{a: a, minGallop: initialGallop}
>    t.run()
>}
>
>func minRunLength(n int) int {
>    r := 0
>    for n >= minMerge {
>        r |= n & 1
>        n >>= 1
>    }
>    return n + r
>}
>
>func (t *timSort) run() {
>    n := len(t.a)
>    if n < 2 {
>        return
>    }
>    if n < minMerge {
>        initRun := t.countRunAndMakeAscending(0, n)
>        t.binaryInsertionSort(0, n, initRun)
>        return
>    }
>    minRun := minRunLength(n)
>    lo, remaining := 0, n
>    for remaining > 0 {
>        length := t.countRunAndMakeAscending(lo, lo+remaining)
>        if length < minRun {
>            force := minRun
>            if remaining < force {
>                force = remaining
>            }
>            t.binaryInsertionSort(lo, lo+force, lo+length)
>            length = force
>        }
>        t.runBase = append(t.runBase, lo)
>        t.runLen = append(t.runLen, length)
>        t.mergeCollapse()
>        lo += length
>        remaining -= length
>    }
>    t.mergeForceCollapse()
>}
>
>func (t *timSort) countRunAndMakeAscending(lo, hi int) int {
>    a := t.a
>    runHi := lo + 1
>    if runHi == hi {
>        return 1
>    }
>    if a[runHi] < a[lo] {
>        runHi++
>        for runHi < hi && a[runHi] < a[runHi-1] {
>            runHi++
>        }
>        for i, j := lo, runHi-1; i < j; i, j = i+1, j-1 {
>            a[i], a[j] = a[j], a[i]
>        }
>    } else {
>        runHi++
>        for runHi < hi && a[runHi-1] <= a[runHi] {
>            runHi++
>        }
>    }
>    return runHi - lo
>}
>
>func (t *timSort) binaryInsertionSort(lo, hi, start int) {
>    a := t.a
>    for i := start; i < hi; i++ {
>        pivot := a[i]
>        pos := lo + sort.Search(i-lo, func(k int) bool { return a[lo+k] > pivot })
>        copy(a[pos+1:i+1], a[pos:i])
>        a[pos] = pivot
>    }
>}
>
>// сколько элементов arr строго меньше key
>func gallopLeft(key int, arr []int) int {
>    n := len(arr)
>    if n == 0 || !(arr[0] < key) {
>        return 0
>    }
>    last, ofs := 0, 1
>    for ofs < n && arr[ofs] < key {
>        last, ofs = ofs, 2*ofs+1
>    }
>    if ofs > n {
>        ofs = n
>    }
>    from := last + 1
>    return from + sort.Search(ofs-from, func(k int) bool { return arr[from+k] >= key })
>}
>
>// сколько элементов arr меньше или равны key
>func gallopRight(key int, arr []int) int {
>    n := len(arr)
>    if n == 0 || key < arr[0] {
>        return 0
>    }
>    last, ofs := 0, 1
>    for ofs < n && arr[ofs] <= key {
>        last, ofs = ofs, 2*ofs+1
>    }
>    if ofs > n {
>        ofs = n
>    }
>    from := last + 1
>    return from + sort.Search(ofs-from, func(k int) bool { return arr[from+k] > key })
>}
>
>func (t *timSort) mergeCollapse() {
>    for len(t.runLen) > 1 {
>        rl := t.runLen
>        n := len(rl) - 2
>        if (n > 0 && rl[n-1] <= rl[n]+rl[n+1]) || (n > 1 && rl[n-2] <= rl[n-1]+rl[n]) {
>            if rl[n-1] < rl[n+1] {
>                n--
>            }
>            t.mergeAt(n)
>        } else if rl[n] <= rl[n+1] {
>            t.mergeAt(n)
>        } else {
>            break
>        }
>    }
>}
>
>func (t *timSort) mergeForceCollapse() {
>    for len(t.runLen) > 1 {
>        n := len(t.runLen) - 2
>        if n > 0 && t.runLen[n-1] < t.runLen[n+1] {
>            n--
>        }
>        t.mergeAt(n)
>    }
>}
>
>func (t *timSort) mergeAt(i int) {
>    a := t.a
>    base1, len1 := t.runBase[i], t.runLen[i]
>    base2, len2 := t.runBase[i+1], t.runLen[i+1]
>    t.runLen[i] = len1 + len2
>    t.runBase = append(t.runBase[:i+1], t.runBase[i+2:]...)
>    t.runLen = append(t.runLen[:i+1], t.runLen[i+2:]...)
>
>    k := gallopRight(a[base2], a[base1:base1+len1])
>    base1 += k
>    len1 -= k
>    if len1 == 0 {
>        return
>    }
>    len2 = gallopLeft(a[base1+len1-1], a[base2:base2+len2])
>    if len2 == 0 {
>        return
>    }
>    if len1 <= len2 {
>        t.mergeLo(base1, len1, base2, len2)
>    } else {
>        t.mergeHi(base1, len1, base2, len2)
>    }
>}
>
>func (t *timSort) mergeLo(base1, len1, base2, len2 int) {
>    a := t.a
>    t.tmp = append(t.tmp[:0], a[base1:base1+len1]...)
>    tmp := t.tmp
>    i, j, d, end2 := 0, base2, base1, base2+len2
>    for i < len1 && j < end2 {
>        winA, winB := 0, 0
>        for i < len1 && j < end2 && winA < t.minGallop && winB < t.minGallop {
>            if a[j] < tmp[i] {
>                a[d] = a[j]
>                d, j, winB, winA = d+1, j+1, winB+1, 0
>            } else {
>                a[d] = tmp[i]
>                d, i, winA, winB = d+1, i+1, winA+1, 0
>            }
>        }
>        if i >= len1 || j >= end2 {
>            break
>        }
>        for {
>            k1 := gallopRight(a[j], tmp[i:len1])
>            copy(a[d:d+k1], tmp[i:i+k1])
>            d, i = d+k1, i+k1
>            if i >= len1 {
>                break
>            }
>            a[d] = a[j]
>            d, j = d+1, j+1
>            if j >= end2 {
>                break
>            }
>            k2 := gallopLeft(tmp[i], a[j:end2])
>            copy(a[d:d+k2], a[j:j+k2])
>            d, j = d+k2, j+k2
>            if j >= end2 {
>                break
>            }
>            a[d] = tmp[i]
>            d, i = d+1, i+1
>            if i >= len1 {
>                break
>            }
>            if t.minGallop > 1 {
>                t.minGallop--
>            }
>            if k1 < initialGallop && k2 < initialGallop {
>                break
>            }
>        }
>        if i >= len1 || j >= end2 {
>            break
>        }
>        t.minGallop += 2
>    }
>    copy(a[d:], tmp[i:len1])
>}
>
>func (t *timSort) mergeHi(base1, len1, base2, len2 int) {
>    a := t.a
>    t.tmp = append(t.tmp[:0], a[base2:base2+len2]...)
>    tmp := t.tmp
>    i, j, d := base1+len1-1, len2-1, base2+len2-1
>    for i >= base1 && j >= 0 {
>        winA, winB := 0, 0
>        for i >= base1 && j >= 0 && winA < t.minGallop && winB < t.minGallop {
>            if tmp[j] < a[i] {
>                a[d] = a[i]
>                d, i, winA, winB = d-1, i-1, winA+1, 0
>            } else {
>                a[d] = tmp[j]
>                d, j, winB, winA = d-1, j-1, winB+1, 0
>            }
>        }
>        if i < base1 || j < 0 {
>            break
>        }
>        for {
>            k1 := (i - base1 + 1) - gallopRight(tmp[j], a[base1:i+1])
>            copy(a[d-k1+1:d+1], a[i-k1+1:i+1])
>            d, i = d-k1, i-k1
>            if i < base1 {
>                break
>            }
>            a[d] = tmp[j]
>            d, j = d-1, j-1
>            if j < 0 {
>                break
>            }
>            k2 := (j + 1) - gallopLeft(a[i], tmp[:j+1])
>            copy(a[d-k2+1:d+1], tmp[j-k2+1:j+1])
>            d, j = d-k2, j-k2
>            if j < 0 {
>                break
>            }
>            a[d] = a[i]
>            d, i = d-1, i-1
>            if i < base1 {
>                break
>            }
>            if t.minGallop > 1 {
>                t.minGallop--
>            }
>            if k1 < initialGallop && k2 < initialGallop {
>                break
>            }
>        }
>        if i < base1 || j < 0 {
>            break
>        }
>        t.minGallop += 2
>    }
>    copy(a[base1:base1+j+1], tmp[:j+1])
>}
>
>func main() {
>    v := []int{5, 2, 9, 1, 5, 6}
>    TimSort(v)
>    fmt.Println(v)
>}
>```

Проверка: C++ и Python-версии сверены со `std::sort` / `sorted` на 5000 случайных массивах (случайные, с повторами, отсортированные, обратные, из готовых кусков — на них работает галоп), устойчивость — со `std::stable_sort`; C++ дополнительно прогнан с AddressSanitizer. ⚠️ Go-версия — перенос того же кода, не запускалась.

>[!info] Источники раздела
>- Tim Peters, [listsort.txt](https://github.com/python/cpython/blob/main/Objects/listsort.txt) — описание алгоритма автором (CPython).
>- [Timsort — Wikipedia](https://en.wikipedia.org/wiki/Timsort): minrun, правила стека, галоп, ошибка 2015 года.
>- Реализация `java.util.TimSort` (OpenJDK) — эталон фрагментов и структуры полной реализации (Алгоритм 3.7).

---

## Вопросы для самопроверки

1. Почему у сортировки слиянием ровно $\log n$ уровней дерева разбиения и почему каждый уровень стоит $O(n)$?
2. Зачем в `merge` нужны сигнальные элементы $\infty$ и когда такой приём ломается?
3. Как замена `<=` на `<` в `merge` влияет на устойчивость сортировки слиянием?
4. Что гарантирует `partition` про расположение элементов относительно опорного и почему после неё опорный больше не трогается?
5. На каких входных данных быстрая сортировка с опорным $arr[r]$ работает за $O(n^2)$ и как этого избежать?
6. Почему сортировка слиянием требует $O(n)$ дополнительной памяти, а быстрая сортировка работает на месте?
7. Почему $\text{minrun}$ выбирают так, чтобы $n / \text{minrun}$ было степенью двойки или чуть меньше, и что будет, если run окажется на один больше степени двойки?
8. Почему Timsort разворачивает только строго убывающие run и сливает только соседние run?
9. Как правила стека $Z > Y + X$ и $Y > X$ ограничивают размер стека и делают слияния сбалансированными?
10. Когда включается режим галопа, почему поиск экспоненциальный (позиции $1, 3, 7, 15, \dots$) и почему на случайных данных галоп почти не используется?
