import { getMyDonationsService } from "../services/myDonations.js";

export const getMyDonationsController = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const donations = await getMyDonationsService(userId);
        res.status(200).json({ donations });
    } catch (err) {
        next(err);
    }
}