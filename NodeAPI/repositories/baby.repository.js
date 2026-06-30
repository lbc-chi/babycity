const { baby: Baby, user: User } = require('../models');
const { Op } = require('sequelize');

class BabyDAL {
  async createBaby(babyData) {
    try {
      const baby = await Baby.create(babyData);
      return baby.toJSON();
    } catch (error) {
      throw new Error('添加宝宝信息失败: ' + error.message);
    }
  }

  async updateBaby(id, userId, babyData) {
    try {
      const baby = await Baby.findOne({ where: { id, userId } });
      if (!baby) throw new Error('宝宝信息不存在');
      const updatedBaby = await baby.update(babyData);
      return updatedBaby.toJSON();
    } catch (error) {
      throw new Error('更新宝宝信息失败: ' + error.message);
    }
  }

  async deleteBaby(id, userId) {
    try {
      const baby = await Baby.findOne({ where: { id, userId } });
      if (!baby) throw new Error('宝宝信息不存在');
      await baby.destroy();
      return true;
    } catch (error) {
      throw new Error('删除宝宝信息失败: ' + error.message);
    }
  }

  async getBabyById(id, userId) {
    try {
      const where = { id };
      if (userId) where.userId = userId;
      const baby = await Baby.findOne({ where });
      return baby ? baby.toJSON() : null;
    } catch (error) {
      throw new Error('获取宝宝信息失败: ' + error.message);
    }
  }

  async getBabiesByUserId(userId) {
    try {
      const babies = await Baby.findAll({
        where: { userId },
        order: [['isDefault', 'DESC'], ['createdAt', 'ASC']]
      });
      return babies.map(b => this.formatBabyWithAge(b.toJSON()));
    } catch (error) {
      throw new Error('获取宝宝列表失败: ' + error.message);
    }
  }

  async getDefaultBaby(userId) {
    try {
      const baby = await Baby.findOne({
        where: { userId, isDefault: true }
      });
      return baby ? this.formatBabyWithAge(baby.toJSON()) : null;
    } catch (error) {
      throw new Error('获取默认宝宝信息失败: ' + error.message);
    }
  }

  async setDefaultBaby(id, userId) {
    try {
      await Baby.update(
        { isDefault: false },
        { where: { userId } }
      );
      const baby = await Baby.findOne({ where: { id, userId } });
      if (!baby) throw new Error('宝宝信息不存在');
      await baby.update({ isDefault: true });
      return baby.toJSON();
    } catch (error) {
      throw new Error('设置默认宝宝失败: ' + error.message);
    }
  }

  formatBabyWithAge(baby) {
    if (!baby || !baby.birthday) return baby;
    const now = new Date();
    const birth = new Date(baby.birthday);
    let months = (now.getFullYear() - birth.getFullYear()) * 12;
    months += now.getMonth() - birth.getMonth();
    const days = now.getDate() - birth.getDate();
    if (days < 0) months -= 1;

    let ageText = '';
    if (months < 1) {
      ageText = `${Math.floor((now - birth) / (1000 * 60 * 60 * 24))}天`;
    } else if (months < 12) {
      ageText = `${months}个月`;
    } else {
      const years = Math.floor(months / 12);
      const remainMonths = months % 12;
      ageText = remainMonths > 0 ? `${years}岁${remainMonths}月` : `${years}岁`;
    }

    return {
      ...baby,
      ageMonths: Math.max(0, months),
      ageText
    };
  }

  async migrateFromUserTable() {
    try {
      const users = await User.findAll({
        where: {
          [Op.and]: [
            { babyName: { [Op.ne]: null } },
            { babyName: { [Op.ne]: '' } }
          ]
        }
      });

      let migratedCount = 0;
      for (const u of users) {
        const existingBabies = await Baby.count({ where: { userId: u.id } });
        if (existingBabies > 0) continue;

        await Baby.create({
          userId: u.id,
          name: u.babyName || '我的宝宝',
          gender: u.babyGender || '未知',
          birthday: u.babyBirthday || new Date(),
          isDefault: true
        });

        await u.update({
          babyName: null,
          babyBirthday: null,
          babyGender: null
        });

        migratedCount++;
      }

      console.log(`[Baby] 数据迁移完成，共迁移 ${migratedCount} 条记录`);
      return { migratedCount, totalUsers: users.length };
    } catch (error) {
      throw new Error('数据迁移失败: ' + error.message);
    }
  }
}

module.exports = new BabyDAL();