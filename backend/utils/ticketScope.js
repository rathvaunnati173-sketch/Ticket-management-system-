import User from "../models/user.model.js";
import ClientCompany from "../models/clientCompany.model.js";

const toIdList = (docs) => docs.map((doc) => doc._id);

export const buildTicketScopeFilterForServiceProvider = async (serviceProviderId) => {
  if (!serviceProviderId) return {};

  const [serviceProviderStaff, serviceProviderEngineers, clientCompanies] = await Promise.all([
    User.find({
      company: serviceProviderId,
      companyModel: "ServiceProvider",
      isActive: true,
    }).select("_id"),
    User.find({
      company: serviceProviderId,
      companyModel: "ServiceProvider",
      role: { $in: ["sp_engineer", "engineer", "Engineer"] },
      isActive: true,
    }).select("_id"),
    ClientCompany.find({
      serviceProvider: serviceProviderId,
      isActive: true,
    }).select("_id"),
  ]);

  const clientCompanyIds = toIdList(clientCompanies);

  const clientUsers = clientCompanyIds.length
    ? await User.find({
        companyModel: "ClientCompany",
        company: { $in: clientCompanyIds },
        isActive: true,
      }).select("_id")
    : [];

  const staffIds = toIdList(serviceProviderStaff);
  const engineerIds = toIdList(serviceProviderEngineers);
  const clientUserIds = toIdList(clientUsers);

  // New records should have `serviceProvider` set.
  // For legacy records, we scope tickets through their creator or assigned engineer.
  return {
    $or: [
      { serviceProvider: serviceProviderId },
      { serviceProvider: null, user: { $in: [...staffIds, ...clientUserIds] } },
      { serviceProvider: null, assignedTo: { $in: engineerIds } },
    ],
  };
};

