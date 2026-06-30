const address = require('../models').address;

function addressdal() {
    // 获取用户的所有地址
    this.getUserAddresses = async function(userId) {
        return await address.findAll({
            where: { userId: userId },
            order: [['isDefault', 'DESC'], ['createdAt', 'DESC']]
        });
    }

    // 根据ID获取地址
    this.getAddressById = async function(id) {
        return await address.findOne({ where: { id: id } });
    }

    // 添加地址
    this.addAddress = async function(model) {
        // 如果设置为默认地址，先取消其他地址的默认状态
        if (model.isDefault) {
            await address.update(
                { isDefault: false },
                { where: { userId: model.userId } }
            );
        }
        return await address.create(model);
    }

    // 更新地址
    this.updateAddress = async function(id, model) {
        // 如果设置为默认地址，先取消其他地址的默认状态
        if (model.isDefault) {
            await address.update(
                { isDefault: false },
                { where: { userId: model.userId } }
            );
        }
        return await address.update(model, { where: { id: id } });
    }

    // 删除地址
    this.deleteAddress = async function(id) {
        return await address.destroy({ where: { id: id } });
    }

    // 设置默认地址
    this.setDefaultAddress = async function(userId, addressId) {
        // 先取消所有地址的默认状态
        await address.update(
            { isDefault: false },
            { where: { userId: userId } }
        );
        // 设置指定地址为默认
        return await address.update(
            { isDefault: true },
            { where: { id: addressId, userId: userId } }
        );
    }

    // 验证地址是否属于指定用户
    this.validateAddressOwnership = async function(userId, addressId) {
        try {
            const addr = await address.findOne({
                where: { id: addressId, userId: userId }
            });
            return addr || null;
        } catch (error) {
            console.error(`Error validating address ownership for user ${userId}:`, error);
            return null;
        }
    }
}

module.exports = new addressdal();
