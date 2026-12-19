package io.github.yuazer.cobblehunt.utils

import com.cobblemon.mod.common.pokemon.Pokemon
import io.github.yuazer.cobblehunt.api.TaskApi
import org.bukkit.Bukkit
import org.bukkit.entity.Player
import taboolib.platform.compat.replacePlaceholder
import taboolib.platform.util.asLangText
import top.maplex.arim.Arim
import kotlin.math.roundToInt

object ScriptUtils {
    private val placeholder = Regex("%[^%]+%")

    fun evalToInt(expression: String, variables: Map<String, Any> = emptyMap()): Int {
        // 将变量替换到表达式中
        var parsedExpression = expression
        variables.forEach { (key, value) ->
            parsedExpression = parsedExpression.replace(key, value.toString(), ignoreCase = true)
        }
        // 使用 Arim 解析表达式
        return when (val result = Arim.fixedCalculator.evaluate(parsedExpression)) {
            else -> result.roundToInt()
        }
    }

    fun evalToDouble(expression: String, variables: Map<String, Any> = emptyMap()): Double {
        // 将变量替换到表达式中
        var parsedExpression = expression
        variables.forEach { (key, value) ->
            parsedExpression = parsedExpression.replace(key, value.toString(), ignoreCase = true)
        }
        // 使用 Arim 解析表达式
        return Arim.fixedCalculator.evaluate(parsedExpression)
    }


    fun evalToInt(expression: String, pokemon: Pokemon): Int {
        return evalToInt(expression, pokemonPapiToMap(pokemon))
    }

    fun evalToDouble(expression: String, pokemon: Pokemon): Double {
        return evalToDouble(expression, pokemonPapiToMap(pokemon))
    }

    fun evalToBoolean(expression: String, variables: Map<String, Any> = emptyMap()): Boolean {
        // Arim 用空格分词。玩家提供的昵称、盒名等只能是一个值，不能注入运算符或再次展开占位符。
        var missing = false
        val parsed = placeholder.replace(expression) { match ->
            val key = match.value
            val value = variables[key] ?: variables[key.lowercase()]
                ?: variables.entries.firstOrNull { it.key.equals(key, ignoreCase = true) }?.value
            if (value == null) missing = true
            value.toString().replace(' ', '#')
        }
        // 未提供的变量不能通过 != 等比较误计进度。
        if (missing) return false
        return try {
            Arim.evaluator.evaluate(parsed)
        } catch (e: Exception) {
            println("布尔表达式计算失败: \"$expression\"")
            false
        }
    }


    fun evalToBoolean(expression: String, pokemon: Pokemon): Boolean {
        return evalToBoolean(expression, pokemonPapiToMap(pokemon))
    }

    /**
     * 自动将任务进度带入表达式进行逻辑判断
     * @param expression 形如 "%capture_Absol% >= 3 && %defeat_Absol% >= 2"
     * @param player 玩家名
     * @param taskName 任务名
     * @return Boolean
     */
    fun evalTaskExpression(expression: String, player: String, taskName: String): Boolean {
        // 获取该玩家该任务所有进度项
        val progressMap = TaskApi.getPlayerTaskAllProgress(player, taskName)
        // 变量Map："%xxx%" -> 进度值
        val variableMap = progressMap.mapKeys { "%${it.key}%" }
        return evalToBoolean(expression, variableMap)
    }

    fun evalTaskListExpression(expression: List<String>, player: String, taskName: String): Boolean {
        val canPass = expression.all { evalTaskExpression(it, player, taskName) }
        if (!canPass) {
            Bukkit.getPlayer(player)?.sendMessage(Bukkit.getPlayer(player)?.asLangText("eval-not-pass"))
        }
        return canPass
    }

    fun evalListToBoolean(expression: List<String>, variables: Map<String, Any> = emptyMap()): Boolean {
        if (expression.isEmpty()) return true
        return expression.all { evalToBoolean(it, variables) }
    }

    fun evalListToBoolean(expression: List<String>, variables: Map<String, Any> = emptyMap(), player: Player): Boolean {
        if (expression.isEmpty()) return true
        val canPass = expression.all { evalToBoolean(it.replacePlaceholder(player), variables) }
        if (!canPass) {
            player.sendMessage(player.asLangText("eval-not-pass"))
        }
        return canPass
    }

    fun evalListToBoolean(expression: List<String>, pokemon: Pokemon): Boolean {
        if (expression.isEmpty()) return true
        return evalListToBoolean(expression, pokemonPapiToMap(pokemon))
    }

    fun pokemonPapiToMap(pokemon: Pokemon): Map<String, Any> = buildMap {
        putPokemon(pokemon)
        pokemon.getOwnerPlayer()?.let { owner ->
            put("%player_name%", owner.gameProfile.name)
            putShoulders(owner)
        }
    }
}
