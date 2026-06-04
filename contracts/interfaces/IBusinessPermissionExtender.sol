// SPDX-License-Identifier: MIT
pragma solidity 0.8.22;

import {IPermissionExtender} from "./IPermissionExtender.sol";

interface IBusinessPermissionExtender is IPermissionExtender {
    function requestBusinessPermissionForUser(address account) external;

    function removeBusinessPermissionForUser(address account) external;
}
