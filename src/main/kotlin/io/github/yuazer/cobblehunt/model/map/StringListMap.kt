package io.github.yuazer.cobblehunt.model.map

/**
 * 玩家任务按首次添加顺序排列，同一任务只能出现一次。读取返回快照。
 */
class StringListMap {

    private val map = HashMap<String, LinkedHashSet<String>>()

    /** 查询：取key对应的List，如果无则返回空List（只读，防止外部直接修改） */
    operator fun get(key: String): List<String> = map[key]?.toList().orEmpty()

    /** 判断是否有该key */
    fun containsKey(key: String): Boolean = map.containsKey(key)

    fun contains(key: String, value: String): Boolean = map[key]?.contains(value) == true

    fun add(key: String, value: String): Boolean =
        map.getOrPut(key) { linkedSetOf() }.add(value)

    /** 插入多个元素到某key下 */
    fun addAll(key: String, values: Collection<String>) {
        map.getOrPut(key) { linkedSetOf() }.addAll(values)
    }

    /** 包括从旧版 YAML 读入的重复记录。只去重任务名，不修改进度。 */
    fun set(key: String, values: Collection<String>) {
        map[key] = LinkedHashSet(values)
    }

    /** 删除key整个List */
    fun remove(key: String): List<String>? = map.remove(key)?.toList()

    /** 删除某key下的某个元素 */
    fun removeValue(key: String, value: String): Boolean =
        map[key]?.remove(value) ?: false

    /** 清空所有数据 */
    fun clear() = map.clear()

    /** 所有key集合 */
    fun keys(): Set<String> = map.keys

    /** 所有列表的快照 */
    fun values(): Collection<List<String>> = map.values.map { it.toList() }

    /** 大小（key数量） */
    val size: Int get() = map.size

    /** 是否为空 */
    fun isEmpty() = map.isEmpty()

    /** 遍历所有 (key, List) */
    fun forEach(action: (String, List<String>) -> Unit) {
        map.forEach { (k, v) -> action(k, v.toList()) }
    }

    override fun toString(): String = map.toString()
}
