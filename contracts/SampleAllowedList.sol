// SPDX-License-Identifier: MIT
pragma solidity 0.8.22;

import {IBusinessPermissionExtender} from "./interfaces/IBusinessPermissionExtender.sol";

contract SampleAllowedList is IBusinessPermissionExtender {
    address public owner;
    address public accreditedIssuer;

    mapping(address => address) public authorisedBusinessUsers;
    mapping(address => bool) public isBusinessIdentifierValid;

    error InvalidAddress(string field);
    error PermissionAlreadyGranted(address account);
    error PermissionNotFound(address account);
    error UnauthorisedAccess(string reason);

    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert UnauthorisedAccess("Only owner can call");
        }
        _;
    }

    modifier onlyAccreditedIssuer() {
        if (msg.sender != accreditedIssuer) {
            revert UnauthorisedAccess("Only accredited issuer can call");
        }
        _;
    }

    modifier onlyRegisteredBusinessIdentifier() {
        if (!isBusinessIdentifierValid[msg.sender]) {
            revert UnauthorisedAccess("Only registered BusinessIdentifier can call");
        }
        _;
    }

    constructor(address initialAccreditedIssuer) {
        if (initialAccreditedIssuer == address(0)) {
            revert InvalidAddress("initialAccreditedIssuer");
        }

        owner = msg.sender;
        accreditedIssuer = initialAccreditedIssuer;
    }

    function setAccreditedIssuer(address newAccreditedIssuer) external onlyOwner {
        if (newAccreditedIssuer == address(0)) {
            revert InvalidAddress("newAccreditedIssuer");
        }

        accreditedIssuer = newAccreditedIssuer;
    }

    function registerBusiness(address businessIdentifier) external onlyAccreditedIssuer {
        if (businessIdentifier == address(0)) {
            revert InvalidAddress("businessIdentifier");
        }

        isBusinessIdentifierValid[businessIdentifier] = true;
        emit BusinessStatus("Registered Business", businessIdentifier);
    }

    function removeBusiness(address businessIdentifier) external onlyAccreditedIssuer {
        if (businessIdentifier == address(0)) {
            revert InvalidAddress("businessIdentifier");
        }

        isBusinessIdentifierValid[businessIdentifier] = false;
        emit BusinessStatus("Removed Business", businessIdentifier);
    }

    function isAllowed(address account) external view returns (bool) {
        address businessIdentifier = authorisedBusinessUsers[account];

        return businessIdentifier != address(0) && isBusinessIdentifierValid[businessIdentifier];
    }

    function requestBusinessPermissionForUser(address account) external onlyRegisteredBusinessIdentifier {
        if (account == address(0)) {
            revert InvalidAddress("account");
        }

        address currentBusinessIdentifier = authorisedBusinessUsers[account];
        if (currentBusinessIdentifier != address(0) && isBusinessIdentifierValid[currentBusinessIdentifier]) {
            revert PermissionAlreadyGranted(account);
        }

        authorisedBusinessUsers[account] = msg.sender;
        emit BusinessPermission("Granted Permission for user", account);
    }

    function removeBusinessPermissionForUser(address account) external onlyRegisteredBusinessIdentifier {
        if (account == address(0)) {
            revert InvalidAddress("account");
        }

        address currentBusinessIdentifier = authorisedBusinessUsers[account];
        if (currentBusinessIdentifier == address(0)) {
            revert PermissionNotFound(account);
        }

        if (currentBusinessIdentifier != msg.sender) {
            revert UnauthorisedAccess("Only granting BusinessIdentifier can remove permission");
        }

        authorisedBusinessUsers[account] = address(0);
        emit BusinessPermission("Removed Permission for user", account);
    }
}
