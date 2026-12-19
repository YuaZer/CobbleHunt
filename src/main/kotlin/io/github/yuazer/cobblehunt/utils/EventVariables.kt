package io.github.yuazer.cobblehunt.utils

import com.cobblemon.mod.common.api.pokemon.stats.Stats
import com.cobblemon.mod.common.api.storage.party.PartyPosition
import com.cobblemon.mod.common.api.storage.pc.PCPosition
import com.cobblemon.mod.common.pokemon.Pokemon
import com.cobblemon.mod.common.pokemon.activestate.ShoulderedState
import com.cobblemon.mod.common.pokemon.properties.HiddenAbilityProperty
import com.cobblemon.mod.common.util.DataKeys
import com.cobblemon.mod.common.util.getPlayer
import com.cobblemon.mod.common.util.isPokemonEntity
import com.cobblemon.mod.common.util.party
import net.minecraft.core.registries.BuiltInRegistries
import net.minecraft.nbt.CompoundTag
import net.minecraft.server.level.ServerPlayer
import net.minecraft.world.item.Item
import net.minecraft.world.item.ItemStack
import org.bukkit.entity.Player
import kotlin.math.roundToInt

internal typealias EventVariables = MutableMap<String, Any>
internal const val NONE = "NONE"

internal fun Item.itemId(): String = BuiltInRegistries.ITEM.getKey(this).toString()
internal fun ItemStack.itemId(): String = if (isEmpty) NONE else item.itemId()

internal fun EventVariables.putPlayer(player: Player) {
    val pos = player.location
    put("%player_uuid%", player.uniqueId.toString())
    put("%player_world%", player.world.name)
    put("%player_x%", pos.blockX)
    put("%player_y%", pos.blockY)
    put("%player_z%", pos.blockZ)
    put("%player_level%", player.level)
    put("%world_time%", player.world.time)
    put("%world_raining%", player.world.hasStorm())
    put("%world_thundering%", player.world.isThundering)
    val serverPlayer = player.uniqueId.getPlayer()
    put("%player_dimension%", serverPlayer?.level()?.dimension()?.location()?.toString() ?: NONE)
    put("%player_biome%", serverPlayer?.let {
        it.level().getBiome(it.blockPosition()).unwrapKey().orElse(null)?.location()?.toString()
    } ?: NONE)
    putShoulders(serverPlayer)
}

internal fun EventVariables.putShoulders(player: ServerPlayer?) {
    fun name(tag: CompoundTag?): String {
        if (player == null || tag == null || !tag.isPokemonEntity()) return NONE
        val data = tag.getCompound(DataKeys.POKEMON)
        if (!data.hasUUID(DataKeys.POKEMON_UUID)) return NONE
        val uuid = data.getUUID(DataKeys.POKEMON_UUID)
        return player.party().firstOrNull { it.uuid == uuid }?.species?.name?.replace(" ", "#") ?: NONE
    }
    put("%left_shoulder_name%", name(player?.shoulderEntityLeft))
    put("%right_shoulder_name%", name(player?.shoulderEntityRight))
}

/** Other Pokémon in a trade, evolution, battle or egg event use the same suffixes. */
internal fun EventVariables.putPokemon(pokemon: Pokemon, prefix: String = "pokemon") {
    fun field(name: String, value: Any?) {
        put("%${prefix}_$name%", value ?: NONE)
    }
    with(pokemon) {
        field("uuid", uuid.toString())
        field("name", species.name.replace(" ", "#"))
        field("species_id", species.resourceIdentifier.toString())
        field("dex_number", species.nationalPokedexNumber)
        field("form", form.name)
        field("nickname", nickname?.string)
        field("gender", gender.name.lowercase())
        field("shiny", shiny)
        field("alpha", isAlpha)
        field("legendary", isLegendary())
        field("mythical", isMythical())
        field("ultra_beast", isUltraBeast())
        field("paradox", hasLabels("paradox"))
        field("regional", hasLabels("regional"))
        field("fossil", hasLabels("fossil"))
        field("baby", hasLabels("baby"))
        field("labels", form.labels.sorted().joinToString(","))
        field("wild", isWild())
        field("tradeable", tradeable)
        field("owner_uuid", getOwnerUUID()?.toString())
        field("original_trainer", originalTrainerName)
        val position = storeCoordinates.get()?.position
        field("storage", when (position) {
            is PartyPosition -> "party"
            is PCPosition -> "pc"
            else -> NONE
        })
        field("slot", when (position) {
            is PartyPosition -> position.slot + 1
            is PCPosition -> position.slot + 1
            else -> 0
        })
        field("box", (position as? PCPosition)?.box?.plus(1) ?: 0)
        field("is_shoulder", state is ShoulderedState)
        field("type_1", primaryType.name)
        field("type_2", secondaryType?.name)
        field("tera_type", teraType.name)
        field("dmax_level", dmaxLevel)
        field("gmax_factor", gmaxFactor)
        field("nature", nature.name.path)
        field("effective_nature", effectiveNature.name.path)
        field("ability", ability.name)
        field("hidden_ability", HiddenAbilityProperty(true).matches(pokemon))
        field("ball", caughtBall.name.toString())
        field("base_catch_rate", form.catchRate)
        field("held_item", heldItem().itemId())
        field("cosmetic_item", cosmeticItem.itemId())
        field("scale", scaleModifier)
        field("height_dm", form.height)
        field("weight_hg", form.weight)
        field("mark", activeMark?.identifier?.toString())
        field("mark_count", marks.size)
        field("egg_groups", form.eggGroups.map { it.name.lowercase() }.sorted().joinToString(","))
        field("aspects", aspects.sorted().joinToString(","))
        field("friendship", friendship)
        field("fullness", currentFullness)
        field("max_fullness", getMaxFullness())
        field("health", currentHealth)
        field("max_health", maxHealth)
        field("status", status?.status?.name?.path)
        field("level", level)
        field("exp", experience)
        val remaining = if (canLevelUpFurther()) getExperienceToNextLevel().coerceAtLeast(0) else 0
        field("exp_to_next_level", remaining)
        val gained = (experience - experienceGroup.getExperience(level)).coerceAtLeast(0)
        field("exp_percentage_to_next_level", if (remaining == 0) 100 else (100.0 * gained / (gained + remaining)).roundToInt())
        for (slot in 0..3) field("move_${slot + 1}", moveSet[slot]?.name)
        for (stat in Stats.PERMANENT) {
            val key = stat.identifier.path
            field("ivs_$key", ivs[stat] ?: 0)
            field("evs_$key", evs[stat] ?: 0)
            field("stat_$key", getStat(stat))
            field("base_$key", form.baseStats[stat] ?: 0)
        }
        field("base_total", form.baseStats.values.sum())
        field("ivs_total", ivs.sumOf { it.value })
        field("evs_total", evs.sumOf { it.value })
        field("perfect_ivs", ivs.count { it.value == 31 })
    }
}
