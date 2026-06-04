// SPDX-License-Identifier: MIT
pragma solidity 0.8.22;

interface IPermissionExtender {
    event BusinessPermission(string description, address indexed account);
    event BusinessStatus(string description, address indexed businessIdentifier);

    function isAllowed(address account) external view returns (bool);
}
